import { env } from "~/env";
import { flyerEmail, plantillaEmail, type ImagenMail } from "~/server/email-plantilla";

/**
 * Un mensaje que escribe el admin desde la Bandeja, armado como mail.
 *
 * Vive acá y no en `server/` porque lo usan los dos lados: el servidor al
 * mandar y la pantalla para la vista previa, que se arma mientras se escribe
 * sin ir al servidor. Una sola función para los dos es la garantía de que lo
 * que se ve en la vista previa es lo que llega.
 */

/**
 * Dónde va la imagen, si hay:
 * - `banner`: a lo ancho, arriba, y el texto debajo, en la plantilla.
 * - `cuerpo`: el flyer dentro de la plantilla, debajo del texto.
 * - `sola`: el mail es la imagen, sin plantilla ni texto.
 */
export const POSICIONES_IMAGEN = [
  { valor: "banner", etiqueta: "Arriba, como banner" },
  { valor: "cuerpo", etiqueta: "En la plantilla, debajo del texto" },
  { valor: "sola", etiqueta: "Sola, como flyer" },
] as const;
export type PosicionImagen = (typeof POSICIONES_IMAGEN)[number]["valor"];

export type ContenidoMensaje = {
  asunto: string;
  /** El título grande del mail. Vacío usa el asunto. */
  titulo: string;
  /** Párrafos separados por una línea en blanco. Con el flyer solo, opcional. */
  mensaje: string;
  /** Si lleva el botón al plan de pagos de cada familia. */
  boton: boolean;
  imagen: {
    id: string;
    posicion: PosicionImagen;
    /** A dónde lleva al tocarla. Vacío, a ningún lado. */
    enlace: string;
  } | null;
};

/** Lo que se puede escribir entre llaves y se reemplaza por familia. */
export const VARIABLES_MENSAJE = [
  { clave: "alumno", ayuda: "nombre del alumno" },
  { clave: "curso", ayuda: "nombre del curso" },
] as const;

export const TEXTO_BOTON = "Ver mi plan de pagos";

/** Dónde se ve una imagen subida para un mensaje. */
export const urlImagenMensaje = (id: string) =>
  `${env.NEXT_PUBLIC_APP_URL}/api/mail/imagen/${id}`;

/** El flyer solo no lleva texto en el mail: el mensaje pasa a ser opcional. */
export const esFlyerSolo = (c: Pick<ContenidoMensaje, "imagen">) =>
  c.imagen?.posicion === "sola";

/** ¿El mensaje nombra al alumno? Entonces dos hermanos reciben uno cada uno. */
export function usaAlumno(c: Pick<ContenidoMensaje, "asunto" | "titulo" | "mensaje">) {
  return /\{alumno\}/.test(`${c.asunto} ${c.titulo} ${c.mensaje}`);
}

function reemplazar(texto: string, vars: Record<string, string>) {
  return texto.replace(/\{(\w+)\}/g, (crudo, nombre: string) =>
    nombre in vars ? (vars[nombre] ?? crudo) : crudo,
  );
}

export function armarMensaje(
  c: ContenidoMensaje,
  vars: { alumno: string; curso: string },
  /** El link personal al plan de la familia. En la vista previa no hay. */
  link: string,
) {
  const con = (t: string) => reemplazar(t, vars);
  const asunto = con(c.asunto.trim());
  const titulo = con(c.titulo.trim() || c.asunto.trim());
  const parrafos = con(c.mensaje)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const boton = c.boton ? { texto: TEXTO_BOTON, url: link } : undefined;

  const imagen: ImagenMail | null = c.imagen
    ? {
        src: urlImagenMensaje(c.imagen.id),
        alt: asunto,
        href: c.imagen.enlace.trim() || undefined,
      }
    : null;

  // La versión en texto plano: la que lee un cliente que no muestra HTML, y la
  // que miran los filtros. Con el flyer solo es lo único con palabras.
  const texto = [
    "Hola,",
    "",
    parrafos.length ? parrafos.join("\n\n") : asunto,
    ...(imagen ? ["", `Ver la imagen: ${imagen.src}`] : []),
    ...(imagen?.href ? [`Más información: ${imagen.href}`] : []),
    ...(boton ? ["", `${boton.texto}: ${boton.url}`] : []),
    "",
    "Halley Audiovisual",
  ].join("\n");

  const preheader = (parrafos[0] ?? asunto).slice(0, 140);

  if (imagen && c.imagen?.posicion === "sola") {
    return { asunto, texto, html: flyerEmail({ preheader, titulo, imagen }) };
  }

  const html = plantillaEmail({
    preheader,
    titulo,
    saludo: "Hola,",
    parrafos,
    boton,
    banner: imagen && c.imagen?.posicion === "banner" ? imagen : undefined,
    flyer: imagen && c.imagen?.posicion === "cuerpo" ? imagen : undefined,
  });

  return { asunto, texto, html };
}
