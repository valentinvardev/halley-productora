import "server-only";

import { randomUUID } from "node:crypto";

import type { ContenidoMensaje } from "~/lib/mensaje";
import { destinatarios } from "./alumnos";
import { db } from "./db";
import { filtroMasivo } from "./entrega";
import { notificarMensaje } from "./notificaciones";
import { objetoExiste, s3Configurado, urlDeSubida } from "./s3";

/* --------------------------------------------------- la imagen del mensaje */

/**
 * JPG, PNG y GIF: los que muestra cualquier cliente de correo. El GIF animado
 * se ve animado casi en todos lados; Outlook de escritorio muestra el primer
 * cuadro.
 */
export const TIPOS_IMAGEN_MENSAJE = ["image/jpeg", "image/png", "image/gif"] as const;
export type TipoImagenMensaje = (typeof TIPOS_IMAGEN_MENSAJE)[number];

/** La key sale del id: la ruta que la sirve no consulta la base. */
export const keyDeImagenMensaje = (id: string) => `mails/${id}`;

export class ErrorMensaje extends Error {}

/** La URL firmada para que el navegador suba la imagen directo a S3. */
export async function urlParaSubirImagen(contentType: TipoImagenMensaje) {
  if (!s3Configurado()) {
    throw new ErrorMensaje("Falta configurar S3 para poder subir imágenes.");
  }
  const id = randomUUID();
  const { url } = await urlDeSubida(keyDeImagenMensaje(id), contentType);
  return { url, id };
}

/** Confirma que la imagen terminó de subirse antes de usarla. */
export async function confirmarImagen(id: string) {
  if (!(await objetoExiste(keyDeImagenMensaje(id)))) {
    throw new ErrorMensaje("La imagen no terminó de subirse. Probá de nuevo.");
  }
  return { ok: true };
}

/**
 * Mensajes que escribe el admin para los cursos de un colegio.
 *
 * La Bandeja muestra un botón por colegio; adentro se eligen los cursos y, si
 * un curso tiene carpetas, cuáles. "Colegio" es lo que agrupa el panel: el
 * colegio cargado en Grupos, o, para los cursos que no están en ninguno, el
 * nombre de colegio que figura en el curso. Así cada colegio tiene su botón
 * aunque nadie lo haya agrupado.
 *
 * Sólo cursos de egresados: un particular es una familia sola, y a ella se le
 * escribe directo.
 */

/** Las carpetas de un curso que se eligen, o `null` para el curso entero. */
export type Eleccion = { grupoId: string; carpetas: string[] | null };

/** La carpeta de los alumnos que no están en ninguna. */
export const SIN_CARPETA = "sin-carpeta";

export async function colegiosParaMensajes() {
  const [grupos, sinCarpeta] = await Promise.all([
    db.grupo.findMany({
      where: { tipo: "EGRESADOS" },
      orderBy: { nombre: "asc" },
      select: {
        id: true,
        nombre: true,
        subtitulo: true,
        modoPrueba: true,
        colegio: { select: { id: true, nombre: true } },
        subgrupos: {
          orderBy: [{ orden: "asc" }, { creadoEn: "asc" }],
          select: { id: true, nombre: true, _count: { select: { alumnos: true } } },
        },
        _count: { select: { alumnos: true } },
      },
    }),
    db.alumno.groupBy({
      by: ["grupoId"],
      where: { subgrupoId: null },
      _count: true,
    }),
  ]);
  const sueltosPorGrupo = new Map(sinCarpeta.map((s) => [s.grupoId, s._count]));

  const colegios = new Map<
    string,
    {
      clave: string;
      nombre: string;
      cursos: {
        id: string;
        nombre: string;
        alumnos: number;
        prueba: boolean;
        carpetas: { id: string; nombre: string; alumnos: number }[];
      }[];
    }
  >();

  for (const g of grupos) {
    const nombre = (g.colegio?.nombre ?? g.subtitulo).trim();
    const clave = g.colegio ? `c:${g.colegio.id}` : `s:${nombre.toLowerCase()}`;
    const colegio = colegios.get(clave) ?? { clave, nombre, cursos: [] };
    const sueltos = sueltosPorGrupo.get(g.id) ?? 0;
    colegio.cursos.push({
      id: g.id,
      nombre: g.nombre,
      alumnos: g._count.alumnos,
      prueba: g.modoPrueba,
      // Sin carpetas no hay nada que elegir adentro: el curso va entero.
      carpetas: g.subgrupos.length
        ? [
            ...g.subgrupos.map((s) => ({
              id: s.id,
              nombre: s.nombre,
              alumnos: s._count.alumnos,
            })),
            ...(sueltos
              ? [{ id: SIN_CARPETA, nombre: "Sin carpeta", alumnos: sueltos }]
              : []),
          ]
        : [],
    });
    colegios.set(clave, colegio);
  }

  return [...colegios.values()].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es"),
  );
}

/**
 * A quiénes les llega, y por qué los demás quedan afuera.
 *
 * Devuelve pares alumno y dirección, uno por cada casilla que va a recibir.
 * Qué hermanos comparten casilla lo decide la pantalla: depende de si el
 * mensaje nombra al alumno, y eso cambia mientras se escribe.
 */
export async function alcanceDeMensaje(eleccion: Eleccion[]) {
  if (eleccion.length === 0) {
    return { pares: [], familias: 0, descartes: {}, muestra: null };
  }

  const alumnos = await db.alumno.findMany({
    where: {
      OR: eleccion.map((e) => {
        if (e.carpetas === null) return { grupoId: e.grupoId };
        const ids = e.carpetas.filter((c) => c !== SIN_CARPETA);
        return {
          grupoId: e.grupoId,
          OR: [
            ...(ids.length ? [{ subgrupoId: { in: ids } }] : []),
            ...(e.carpetas.includes(SIN_CARPETA) ? [{ subgrupoId: null }] : []),
          ],
        };
      }),
      grupo: { tipo: "EGRESADOS" },
    },
    orderBy: { nombre: "asc" },
    select: {
      id: true,
      nombre: true,
      emailContacto: true,
      grupo: { select: { nombre: true } },
      tutores: { select: { cuenta: { select: { email: true } } } },
    },
  });

  const recibe = await filtroMasivo();
  const descartes: Record<string, number> = {};
  const descartar = (motivo: string) => {
    descartes[motivo] = (descartes[motivo] ?? 0) + 1;
  };
  const pares: { alumnoId: string; email: string }[] = [];
  let familias = 0;
  let muestra: { alumno: string; curso: string } | null = null;

  for (const a of alumnos) {
    const emails = [...new Set(destinatarios(a).map((e) => e.trim().toLowerCase()))];
    if (emails.length === 0) {
      descartar("sin email");
      continue;
    }
    const estados = await Promise.all(emails.map(recibe));
    const buenos = emails.filter((_, i) => estados[i] === "ok");
    if (buenos.length === 0) {
      descartar(
        estados.includes("queja")
          ? "marcaron un correo como spam"
          : "con la dirección rebotada o mal escrita",
      );
      continue;
    }
    familias += 1;
    muestra ??= { alumno: a.nombre, curso: a.grupo.nombre };
    for (const email of buenos) pares.push({ alumnoId: a.id, email });
  }

  return { pares, familias, descartes, muestra };
}

/**
 * Manda una tanda. Cada par se vuelve a mirar: la dirección tiene que seguir
 * siendo de esa familia, así una lista vieja en la pantalla no le escribe a
 * alguien que ya no corresponde.
 */
export async function mandarTanda(
  pares: { alumnoId: string; email: string }[],
  contenido: ContenidoMensaje,
) {
  // Una imagen que no está en S3 dejaría un cuadro roto en cada mail. Se mira
  // una vez por tanda, antes de mandar ninguno.
  if (contenido.imagen && !(await objetoExiste(keyDeImagenMensaje(contenido.imagen.id)))) {
    throw new ErrorMensaje("La imagen del mensaje no está subida. Volvé a subirla.");
  }

  let enviados = 0;
  const fallados: { alumno: string; motivo: string }[] = [];

  for (const p of pares) {
    const alumno = await db.alumno.findUnique({
      where: { id: p.alumnoId },
      include: { grupo: true, tutores: { include: { cuenta: true } } },
    });
    if (!alumno) continue;
    const suyas = destinatarios(alumno).map((e) => e.trim().toLowerCase());
    if (!suyas.includes(p.email.trim().toLowerCase())) {
      fallados.push({ alumno: alumno.nombre, motivo: "esa dirección ya no es de la familia" });
      continue;
    }
    try {
      await notificarMensaje({ alumno, grupo: alumno.grupo, email: p.email }, contenido);
      enviados += 1;
    } catch (e) {
      fallados.push({
        alumno: alumno.nombre,
        motivo: e instanceof Error ? e.message : "error desconocido",
      });
    }
  }
  return { enviados, fallados };
}
