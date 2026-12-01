import "server-only";

import { randomUUID } from "node:crypto";

import { env } from "~/env";
import { contacto } from "./ajustes";
import { db } from "./db";
import { objetoExiste, s3Configurado, urlDeSubida } from "./s3";

/**
 * La sección de Instagram de los mails: que las familias sigan a Halley.
 *
 * Son unas pocas fotos que sube el admin y un botón al perfil de Instagram que
 * figura en Ajustes. Se probó traer los posts solos con la API de Meta y se
 * descartó: pide una app en Meta, un token que vence y una cuenta profesional,
 * para algo que se resuelve subiendo dos o tres fotos cada tanto.
 *
 * Las fotos van a S3 y se sirven desde una dirección fija de Halley,
 * `/api/instagram/<id>`. Quitar una foto la saca de la sección pero no la
 * borra de S3: los mails que ya salieron la siguen mostrando.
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
 * Sólo JPG y PNG: son los que muestra cualquier cliente de correo. WebP o
 * HEIC (la foto del iPhone) salen como un cuadro roto en Outlook.
 */
export const TIPOS_FOTO = ["image/jpeg", "image/png"] as const;
export type TipoFoto = (typeof TIPOS_FOTO)[number];

type Foto = { id: string };

/** La key en S3 sale del id: así la ruta que sirve la foto no consulta la base. */
export const keyDeFoto = (id: string) => `instagram/${id}`;

async function leer() {
  const filas = await db.ajuste.findMany({
    where: { clave: { in: Object.values(CLAVES) } },
  });
  const m = new Map(filas.map((f) => [f.clave, f.valor]));
  return {
    fotos: json<Foto[]>(m.get(CLAVES.fotos), []),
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

/* -------------------------------------------------------------- el panel */

export class ErrorFoto extends Error {}

/** La URL firmada para que el navegador suba una foto directo a S3. */
export async function urlParaSubirFoto(contentType: TipoFoto) {
  if (!s3Configurado()) {
    throw new ErrorFoto("Falta configurar S3 para poder subir fotos.");
  }
  const { fotos } = await leer();
  if (fotos.length >= MAX_FOTOS) {
    throw new ErrorFoto(`Ya hay ${MAX_FOTOS} fotos. Quitá una para subir otra.`);
  }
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
  const { fotos } = await leer();
  if (fotos.some((f) => f.id === id)) return;
  if (fotos.length >= MAX_FOTOS) {
    throw new ErrorFoto(`Ya hay ${MAX_FOTOS} fotos. Quitá una para subir otra.`);
  }
  if (!(await objetoExiste(keyDeFoto(id)))) {
    throw new ErrorFoto("La foto no terminó de subirse. Probá de nuevo.");
  }
  await guardar(CLAVES.fotos, [...fotos, { id }]);
}

/** La saca de la sección. El archivo queda: lo usan los mails que ya salieron. */
export async function quitarFoto(id: string) {
  const { fotos } = await leer();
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
  const { fotos, correos } = await leer();
  const { instagram: perfil } = await contacto();
  return {
    perfil,
    usuario: usuarioDe(perfil),
    correos,
    opcionesCorreos: CORREOS_INSTAGRAM.map(({ id, etiqueta }) => ({ id, etiqueta })),
    fotos: fotos.map((f) => ({ id: f.id, imagen: `/api/instagram/${f.id}` })),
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
    const { fotos, correos } = await leer();
    if (!correos.includes(correo)) return null;
    const { instagram: perfil } = await contacto();
    if (!perfil) return null;
    return {
      usuario: usuarioDe(perfil),
      perfil,
      fotos: fotos.slice(0, MAX_FOTOS).map((f) => ({
        imagen: `${env.NEXT_PUBLIC_APP_URL}/api/instagram/${f.id}`,
      })),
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
