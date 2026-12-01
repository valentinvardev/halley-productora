import "server-only";

import { randomUUID } from "node:crypto";

import { CATEGORIAS } from "~/app/_datos/categorias";
import { env } from "~/env";
import { contacto } from "./ajustes";
import { db } from "./db";
import { objetoExiste, s3Configurado, urlDeSubida } from "./s3";

/**
 * La sección de Instagram de los mails: que las familias sigan a Halley.
 *
 * Son hasta tres fotos y un botón al perfil de Instagram que figura en
 * Ajustes. Se probó traer los posts solos con la API de Meta y se descartó:
 * pide una app en Meta, un token que vence y una cuenta profesional, para algo
 * que se resuelve con dos o tres fotos.
 *
 * Las fotos salen de la vitrina de la web, que ya tiene las mejores de cada
 * evento, o se suben a mano. Nunca de las galerías de las familias: ésas son
 * fotos de chicos entregadas a cada familia, no algo para un mail a todas.
 * Mientras nadie elija, salen las tres primeras de Egresados de la vitrina.
 *
 * Las subidas a mano van a S3 y se sirven desde `/api/instagram/<id>`; las de
 * la vitrina, desde `/api/contenido/<id>`, en su versión chica. Quitar una
 * foto la saca de la sección pero no borra nada: los mails que ya salieron la
 * siguen mostrando.
 */

const CLAVES = {
  fotos: "instagramFotos",
  correos: "instagramCorreos",
} as const;

/** Los mails que pueden llevar la sección, con su id de plantilla. */
export const CORREOS_INSTAGRAM = [
  { id: "planTerminado", etiqueta: "Plan terminado", porDefecto: true },
  { id: "pagoRecibido", etiqueta: "Pago acreditado", porDefecto: false },
  { id: "valoracion", etiqueta: "Pedido de valoración", porDefecto: false },
] as const;
export type CorreoInstagram = (typeof CORREOS_INSTAGRAM)[number]["id"];

/** Una fila en el mail. Más fotos harían de la sección un catálogo. */
export const MAX_FOTOS = 3;

/**
 * Sólo JPG y PNG para subir: son los que muestra cualquier cliente de correo.
 * WebP o HEIC (la foto del iPhone) salen como un cuadro roto en Outlook.
 */
export const TIPOS_FOTO = ["image/jpeg", "image/png"] as const;
export type TipoFoto = (typeof TIPOS_FOTO)[number];

/**
 * De la vitrina entran JPG, PNG y WebP. WebP lo muestran Gmail, Hotmail en la
 * web y Apple Mail, que son casi todas las familias; AVIF no, y queda afuera.
 */
const EXTENSIONES_VITRINA = /\.(jpe?g|png|webp)$/i;

/** `vitrina`: una pieza de Contenidos. Sin origen: una foto subida acá. */
type Foto = { id: string; origen?: "vitrina" };

/** La key en S3 sale del id: así la ruta que sirve la foto no consulta la base. */
export const keyDeFoto = (id: string) => `instagram/${id}`;

/** Dónde se ve cada foto. `base` vacía da la ruta relativa, para el panel. */
function urlDe(f: Foto, base = "") {
  return f.origen === "vitrina"
    ? `${base}/api/contenido/${f.id}?m=1`
    : `${base}/api/instagram/${f.id}`;
}

async function leer() {
  const filas = await db.ajuste.findMany({
    where: { clave: { in: Object.values(CLAVES) } },
  });
  const m = new Map(filas.map((f) => [f.clave, f.valor]));
  return {
    /** `null`: nadie eligió todavía, y salen las de fábrica. */
    elegidas: json<Foto[] | null>(m.get(CLAVES.fotos), null),
    correos: correosElegidos(m.get(CLAVES.correos)),
  };
}

async function guardar(clave: string, valor: unknown) {
  const texto = JSON.stringify(valor);
  await db.ajuste.upsert({
    where: { clave },
    create: { clave, valor: texto },
    update: { valor: texto },
  });
}

function json<T>(texto: string | undefined, porDefecto: T): T {
  try {
    return texto ? (JSON.parse(texto) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}

function correosElegidos(guardado: string | undefined): CorreoInstagram[] {
  const lista = json<string[] | null>(guardado, null);
  if (!lista) {
    return CORREOS_INSTAGRAM.filter((c) => c.porDefecto).map((c) => c.id);
  }
  return CORREOS_INSTAGRAM.map((c) => c.id).filter((id) => lista.includes(id));
}

/** El usuario que se muestra en el botón, sacado del link de Ajustes. */
function usuarioDe(perfil: string) {
  try {
    return new URL(perfil).pathname.split("/").filter(Boolean)[0] ?? "";
  } catch {
    return "";
  }
}

/* ------------------------------------------------------------ la vitrina */

/** Las fotos de la vitrina que pueden ir en un mail, por categoría. */
export async function fotosDeLaVitrina() {
  const filas = await db.contenido.findMany({
    where: {
      tipo: "imagen",
      youtubeId: null,
      categoria: { in: CATEGORIAS.map((c) => c.slug) },
    },
    orderBy: [{ orden: "asc" }, { creadoEn: "asc" }],
    select: { id: true, categoria: true, s3Key: true, s3KeyMini: true },
  });
  return filas
    .filter((f) => EXTENSIONES_VITRINA.test(f.s3KeyMini ?? f.s3Key))
    .map((f) => ({
      id: f.id,
      categoria: f.categoria,
      imagen: urlDe({ id: f.id, origen: "vitrina" }),
    }));
}

/**
 * Las de fábrica: las tres primeras de Egresados, que es a quien le escriben
 * estos mails. Si Egresados no tiene, las primeras de cualquier categoría.
 */
async function fotosDeFabrica(): Promise<Foto[]> {
  const vitrina = await fotosDeLaVitrina();
  const egresados = vitrina.filter((f) => f.categoria === "egresados");
  return (egresados.length ? egresados : vitrina)
    .slice(0, MAX_FOTOS)
    .map((f) => ({ id: f.id, origen: "vitrina" as const }));
}

/** Las fotos vigentes: las elegidas o, si nadie eligió, las de fábrica. */
async function fotosVigentes() {
  const { elegidas } = await leer();
  return elegidas
    ? { fotos: elegidas, deFabrica: false }
    : { fotos: await fotosDeFabrica(), deFabrica: true };
}

/* -------------------------------------------------------------- el panel */

export class ErrorFoto extends Error {}

const LLENO = `Ya hay ${MAX_FOTOS} fotos. Quitá una para sumar otra.`;

/** La URL firmada para que el navegador suba una foto directo a S3. */
export async function urlParaSubirFoto(contentType: TipoFoto) {
  if (!s3Configurado()) {
    throw new ErrorFoto("Falta configurar S3 para poder subir fotos.");
  }
  const { fotos } = await fotosVigentes();
  if (fotos.length >= MAX_FOTOS) throw new ErrorFoto(LLENO);
  const id = randomUUID();
  const { url } = await urlDeSubida(keyDeFoto(id), contentType);
  return { url, id };
}

/**
 * Suma a la sección una foto ya subida.
 *
 * Se mira que el archivo esté en S3 antes de anotarlo: una subida cortada no
 * puede dejar en los mails un cuadro que no carga.
 */
export async function agregarFoto(id: string) {
  const { fotos } = await fotosVigentes();
  if (fotos.some((f) => f.id === id)) return;
  if (fotos.length >= MAX_FOTOS) throw new ErrorFoto(LLENO);
  if (!(await objetoExiste(keyDeFoto(id)))) {
    throw new ErrorFoto("La foto no terminó de subirse. Probá de nuevo.");
  }
  await guardar(CLAVES.fotos, [...fotos, { id }]);
}

/** Suma una foto de la vitrina. */
export async function elegirDeLaVitrina(id: string) {
  const { fotos } = await fotosVigentes();
  if (fotos.some((f) => f.id === id)) return;
  if (fotos.length >= MAX_FOTOS) throw new ErrorFoto(LLENO);
  const vitrina = await fotosDeLaVitrina();
  if (!vitrina.some((f) => f.id === id)) {
    throw new ErrorFoto("Esa foto ya no está en la vitrina.");
  }
  await guardar(CLAVES.fotos, [...fotos, { id, origen: "vitrina" }]);
}

/**
 * La saca de la sección. El archivo queda: lo usan los mails que ya salieron.
 * Quitar una de fábrica deja elegidas las otras dos: desde ahí manda lo que
 * eligió el admin.
 */
export async function quitarFoto(id: string) {
  const { fotos } = await fotosVigentes();
  await guardar(
    CLAVES.fotos,
    fotos.filter((f) => f.id !== id),
  );
}

export async function guardarCorreos(correos: CorreoInstagram[]) {
  await guardar(CLAVES.correos, correos);
}

/** Lo que ve el panel. */
export async function estadoInstagram() {
  const { correos } = await leer();
  const { fotos, deFabrica } = await fotosVigentes();
  const { instagram: perfil } = await contacto();
  return {
    perfil,
    usuario: usuarioDe(perfil),
    correos,
    opcionesCorreos: CORREOS_INSTAGRAM.map(({ id, etiqueta }) => ({ id, etiqueta })),
    fotos: fotos.map((f) => ({
      id: f.id,
      origen: f.origen ?? ("subida" as const),
      imagen: urlDe(f),
    })),
    deFabrica,
    maxFotos: MAX_FOTOS,
    s3: s3Configurado(),
  };
}

/* ------------------------------------------------------------- los mails */

export type SeccionInstagram = {
  usuario: string;
  perfil: string;
  fotos: { imagen: string }[];
};

/**
 * La sección para un mail, o null si ese mail no la lleva o no hay perfil.
 *
 * Nunca falla: cualquier problema devuelve null y el mail sale sin la sección.
 * El mail del plan terminado sale del webhook de pagos, y una sección de
 * Instagram no puede ser el motivo por el que no salga.
 */
export async function seccionInstagram(
  correo: CorreoInstagram,
): Promise<SeccionInstagram | null> {
  try {
    const { correos } = await leer();
    if (!correos.includes(correo)) return null;
    const { instagram: perfil } = await contacto();
    if (!perfil) return null;
    const { fotos } = await fotosVigentes();
    return {
      usuario: usuarioDe(perfil),
      perfil,
      fotos: fotos
        .slice(0, MAX_FOTOS)
        .map((f) => ({ imagen: urlDe(f, env.NEXT_PUBLIC_APP_URL) })),
    };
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
