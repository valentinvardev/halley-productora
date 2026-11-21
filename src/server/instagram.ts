import "server-only";

import { env } from "~/env";
import { contacto } from "./ajustes";
import { db } from "./db";
import { objetoExiste, s3Configurado, subirObjeto } from "./s3";

/**
 * La sección de Instagram de los mails: que las familias sigan a Halley.
 *
 * Los posts se traen solos de la cuenta con la API de Instagram (la variante
 * "con inicio de sesión de Instagram", que no pide página de Facebook). La
 * conexión es un token largo que se genera en el panel de Meta y se pega en el
 * de Halley; dura 60 días y acá se renueva solo cada semana, mientras se use.
 *
 * Las fotos se copian a S3. Las URLs que da Instagram están firmadas y vencen
 * en horas: un mail que se abre a la semana mostraría cuadros rotos. Copiadas,
 * cada foto tiene una dirección propia y fija (`/api/instagram/<id>`) y no se
 * borran nunca, así los mails viejos siguen viéndose aunque el post ya no
 * esté entre los últimos.
 *
 * Nada de esto puede tumbar un mail. La sección se arma con lo que ya está
 * guardado y, si hace falta actualizar, se actualiza por detrás: el mail del
 * plan terminado sale del webhook de pagos y no va a esperar a Instagram.
 */

const VERSION = "v27.0";

const CLAVES = {
  token: "instagramToken",
  tokenDesde: "instagramTokenDesde",
  tokenVence: "instagramTokenVence",
  cuentaId: "instagramCuentaId",
  usuario: "instagramUsuario",
  posts: "instagramPosts",
  ocultos: "instagramOcultos",
  sincronizadoEl: "instagramSincronizadoEl",
  error: "instagramError",
  cantidad: "instagramCantidad",
  correos: "instagramCorreos",
} as const;
type Clave = keyof typeof CLAVES;

/** Los mails que pueden llevar la sección, con su id de plantilla. */
export const CORREOS_INSTAGRAM = [
  { id: "planTerminado", etiqueta: "Plan terminado", porDefecto: true },
  { id: "pagoRecibido", etiqueta: "Pago acreditado", porDefecto: false },
  { id: "valoracion", etiqueta: "Pedido de valoración", porDefecto: false },
] as const;
export type CorreoInstagram = (typeof CORREOS_INSTAGRAM)[number]["id"];

/** Cuántos posts trae cada actualización. De ahí se eligen los que salen. */
const TRAER = 12;
/** Cada cuánto se renueva el token. Instagram pide que tenga al menos un día. */
const RENOVAR_CADA_MS = 7 * 86_400_000;
/** Pasado esto, el próximo mail pide una actualización por detrás. */
const VIEJO_MS = 12 * 3_600_000;
/** Una foto más grande que esto no es una foto de Instagram. */
const MAX_BYTES = 8 * 1024 * 1024;

export type PostInstagram = {
  id: string;
  enlace: string;
  texto: string;
  tipo: string;
  fecha: string;
};

async function leer(): Promise<Record<Clave, string>> {
  const filas = await db.ajuste.findMany({
    where: { clave: { in: Object.values(CLAVES) } },
  });
  const m = new Map(filas.map((f) => [f.clave, f.valor]));
  const salida = {} as Record<Clave, string>;
  for (const [nombre, clave] of Object.entries(CLAVES)) {
    salida[nombre as Clave] = m.get(clave) ?? "";
  }
  return salida;
}

async function guardar(cambios: Partial<Record<Clave, string>>) {
  await db.$transaction(
    Object.entries(cambios).map(([nombre, valor]) =>
      db.ajuste.upsert({
        where: { clave: CLAVES[nombre as Clave] },
        create: { clave: CLAVES[nombre as Clave], valor: valor ?? "" },
        update: { valor: valor ?? "" },
      }),
    ),
  );
}

function json<T>(texto: string, porDefecto: T): T {
  try {
    return texto ? (JSON.parse(texto) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}

function correosElegidos(guardado: string): CorreoInstagram[] {
  const lista = json<string[] | null>(guardado, null);
  if (!lista) {
    return CORREOS_INSTAGRAM.filter((c) => c.porDefecto).map((c) => c.id);
  }
  return CORREOS_INSTAGRAM.map((c) => c.id).filter((id) => lista.includes(id));
}

/** El usuario que se muestra: el de la API, o el que sale del link de Ajustes. */
function usuarioDe(usuarioApi: string, perfil: string) {
  if (usuarioApi) return usuarioApi;
  try {
    const partes = new URL(perfil).pathname.split("/").filter(Boolean);
    return partes[0] ?? "";
  } catch {
    return "";
  }
}

const imagenDe = (id: string) => `${env.NEXT_PUBLIC_APP_URL}/api/instagram/${id}`;

/* ------------------------------------------------------- la API de Instagram */

/** Un error de Instagram con el mensaje ya escrito para el panel. */
export class ErrorInstagram extends Error {}

async function pedir<T>(ruta: string, params: Record<string, string>) {
  const url = new URL(ruta, env.INSTAGRAM_API_URL);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  let r: Response;
  try {
    r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new ErrorInstagram("Instagram no contestó. Probá de nuevo en un rato.");
  }
  const cuerpo = (await r.json().catch(() => null)) as
    | (T & { error?: { message?: string; code?: number; type?: string } })
    | null;

  if (!r.ok || cuerpo?.error) {
    const e = cuerpo?.error;
    // 190 es el código de Meta para un token vencido, revocado o inválido.
    // No alcanza con el tipo OAuthException: Meta usa el mismo para el
    // límite de pedidos, y ahí el token está bien.
    if (e?.code === 190) {
      throw new ErrorInstagram(
        "El token no sirve: venció, lo revocaron o no es de la API de Instagram. Hay que generar uno nuevo en el panel de Meta.",
      );
    }
    throw new ErrorInstagram(
      `Instagram contestó con un error${e?.message ? `: ${e.message}` : ` (${r.status})`}.`,
    );
  }
  return cuerpo as T;
}

type Yo = { user_id?: string; id?: string; username?: string; account_type?: string };
type Media = {
  id: string;
  caption?: string;
  media_type?: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
};
const CAMPOS =
  "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp";

/** Copia la foto del post a S3, si todavía no está. */
async function copiarFoto(m: Media) {
  const key = `instagram/${m.id}.jpg`;
  if (await objetoExiste(key)) return true;

  // Un video no tiene foto en media_url (ahí está el video): su cuadro es la
  // miniatura. Un video con música con derechos puede venir sin ninguna de
  // las dos, y ese post se saltea.
  const origen = m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url;
  if (!origen) return false;

  try {
    const r = await fetch(origen, { signal: AbortSignal.timeout(20_000) });
    const tipo = r.headers.get("content-type") ?? "";
    if (!r.ok || !tipo.startsWith("image/")) return false;
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_BYTES) return false;
    await subirObjeto(key, bytes, tipo);
    return true;
  } catch {
    return false;
  }
}

async function renovarSiHaceFalta(c: Record<Clave, string>) {
  const desde = c.tokenDesde ? Date.parse(c.tokenDesde) : 0;
  if (Date.now() - desde < RENOVAR_CADA_MS) return c.token;

  const r = await pedir<{ access_token: string; expires_in?: number }>(
    "/refresh_access_token",
    { grant_type: "ig_refresh_token", access_token: c.token },
  );
  const ahora = Date.now();
  await guardar({
    token: r.access_token,
    tokenDesde: new Date(ahora).toISOString(),
    tokenVence: new Date(
      ahora + (r.expires_in ?? 60 * 86_400) * 1000,
    ).toISOString(),
  });
  return r.access_token;
}

let enCurso: Promise<{ ok: boolean; error?: string }> | null = null;

/**
 * Trae los últimos posts y copia sus fotos.
 *
 * De a una por vez: si dos mails piden actualizar juntos, el segundo espera
 * al primero en vez de bajar las mismas fotos dos veces. Si falla, quedan los
 * posts de la vez anterior y el error a la vista en el panel.
 */
export function sincronizarInstagram() {
  enCurso ??= (async () => {
    try {
      return await sincronizar();
    } finally {
      enCurso = null;
    }
  })();
  return enCurso;
}

async function sincronizar(): Promise<{ ok: boolean; error?: string }> {
  const c = await leer();
  if (!c.token || !c.cuentaId) return { ok: false, error: "Instagram no está conectado." };
  if (!s3Configurado()) {
    const error = "S3 no está configurado: no hay dónde guardar las fotos.";
    await guardar({ error });
    return { ok: false, error };
  }

  try {
    const token = await renovarSiHaceFalta(c);
    const lista = await pedir<{ data?: Media[] }>(
      `/${VERSION}/${c.cuentaId}/media`,
      { fields: CAMPOS, limit: String(TRAER), access_token: token },
    );

    const posts: PostInstagram[] = [];
    for (const base of (lista.data ?? []).slice(0, TRAER)) {
      // La documentación sólo promete los ids en la lista; los campos se piden
      // por post si no vinieron.
      const m = base.permalink
        ? base
        : await pedir<Media>(`/${VERSION}/${base.id}`, {
            fields: CAMPOS,
            access_token: token,
          });
      if (!m.permalink || !/^\d+$/.test(m.id)) continue;
      if (!(await copiarFoto(m))) continue;
      posts.push({
        id: m.id,
        enlace: m.permalink,
        texto: (m.caption ?? "").replace(/\s+/g, " ").trim().slice(0, 140),
        tipo: m.media_type ?? "IMAGE",
        fecha: m.timestamp ?? "",
      });
    }

    await guardar({
      posts: JSON.stringify(posts),
      sincronizadoEl: new Date().toISOString(),
      error: "",
    });
    return { ok: true };
  } catch (e) {
    const error =
      e instanceof ErrorInstagram ? e.message : "No se pudieron traer los posts.";
    if (!(e instanceof ErrorInstagram)) console.error("[instagram]", e);
    await guardar({ error });
    return { ok: false, error };
  }
}

/* -------------------------------------------------------------- el panel */

export async function conectarInstagram(tokenCrudo: string) {
  const token = tokenCrudo.trim();
  const yo = await pedir<Yo>(`/${VERSION}/me`, {
    fields: "user_id,username,account_type",
    access_token: token,
  });
  const cuentaId = yo.user_id ?? yo.id ?? "";
  if (!cuentaId) throw new ErrorInstagram("Instagram no devolvió la cuenta del token.");

  const ahora = Date.now();
  await guardar({
    token,
    // El token del panel de Meta dura 60 días desde que se generó. Se cuenta
    // desde ahora: lo normal es generarlo y pegarlo en el momento.
    tokenDesde: new Date(ahora).toISOString(),
    tokenVence: new Date(ahora + 60 * 86_400_000).toISOString(),
    cuentaId,
    usuario: yo.username ?? "",
    error: "",
  });
  return sincronizarInstagram();
}

/** Desconecta. Las fotos ya copiadas quedan: las usan los mails que ya salieron. */
export async function desconectarInstagram() {
  await db.ajuste.deleteMany({
    where: {
      clave: {
        in: [
          CLAVES.token,
          CLAVES.tokenDesde,
          CLAVES.tokenVence,
          CLAVES.cuentaId,
          CLAVES.usuario,
          CLAVES.posts,
          CLAVES.sincronizadoEl,
          CLAVES.error,
        ],
      },
    },
  });
}

export async function ocultarPost(id: string, oculto: boolean) {
  const c = await leer();
  const ocultos = new Set(json<string[]>(c.ocultos, []));
  if (oculto) ocultos.add(id);
  else ocultos.delete(id);
  await guardar({ ocultos: JSON.stringify([...ocultos]) });
}

export async function guardarPreferencias(p: {
  cantidad: 3 | 6;
  correos: CorreoInstagram[];
}) {
  await guardar({
    cantidad: String(p.cantidad),
    correos: JSON.stringify(p.correos),
  });
}

/** Lo que ve el panel. El token nunca sale de acá. */
export async function estadoInstagram() {
  const c = await leer();
  const { instagram: perfil } = await contacto();
  const ocultos = new Set(json<string[]>(c.ocultos, []));
  const cantidad: 3 | 6 = c.cantidad === "6" ? 6 : 3;
  let visibles = 0;

  return {
    conectado: Boolean(c.token && c.cuentaId),
    usuario: usuarioDe(c.usuario, perfil),
    perfil,
    tokenVence: c.tokenVence ? new Date(c.tokenVence) : null,
    sincronizadoEl: c.sincronizadoEl ? new Date(c.sincronizadoEl) : null,
    error: c.error || null,
    cantidad,
    correos: correosElegidos(c.correos),
    opcionesCorreos: CORREOS_INSTAGRAM.map(({ id, etiqueta }) => ({ id, etiqueta })),
    posts: json<PostInstagram[]>(c.posts, []).map((p) => {
      const oculto = ocultos.has(p.id);
      const enElMail = !oculto && visibles < cantidad;
      if (enElMail) visibles++;
      return { ...p, imagen: `/api/instagram/${p.id}`, oculto, enElMail };
    }),
  };
}

/* ------------------------------------------------------------- los mails */

export type SeccionInstagram = {
  usuario: string;
  perfil: string;
  posts: { imagen: string; enlace: string }[];
};

/**
 * La sección para un mail, o null si ese mail no la lleva.
 *
 * Nunca falla: cualquier problema devuelve null y el mail sale sin la sección.
 * Si lo guardado tiene más de doce horas, pide una actualización por detrás,
 * sin esperarla.
 */
export async function seccionInstagram(
  correo: CorreoInstagram,
): Promise<SeccionInstagram | null> {
  try {
    const c = await leer();
    if (!correosElegidos(c.correos).includes(correo)) return null;

    const { instagram } = await contacto();
    const usuario = usuarioDe(c.usuario, instagram);
    const perfil = instagram || (usuario ? `https://instagram.com/${usuario}` : "");
    if (!perfil) return null;

    const conectado = Boolean(c.token && c.cuentaId);
    const viejo =
      !c.sincronizadoEl || Date.now() - Date.parse(c.sincronizadoEl) > VIEJO_MS;
    if (conectado && viejo) void sincronizarInstagram().catch(() => undefined);

    const ocultos = new Set(json<string[]>(c.ocultos, []));
    const cantidad = c.cantidad === "6" ? 6 : 3;
    const posts = conectado
      ? json<PostInstagram[]>(c.posts, [])
          .filter((p) => !ocultos.has(p.id))
          .slice(0, cantidad)
          .map((p) => ({ imagen: imagenDe(p.id), enlace: p.enlace }))
      : [];

    return { usuario, perfil, posts };
  } catch (e) {
    console.error("[instagram] sección:", e);
    return null;
  }
}

/** Las líneas del texto plano del mail. */
export function textoInstagram(s: SeccionInstagram | null) {
  if (!s) return [];
  return ["", `Seguinos en Instagram${s.usuario ? ` (@${s.usuario})` : ""}: ${s.perfil}`];
}
