import { plantillaEmail } from "~/server/email-plantilla";

/**
 * Un mensaje que escribe el admin desde la Bandeja, armado como mail.
 *
 * Vive acá y no en `server/` porque lo usan los dos lados: el servidor al
 * mandar y la pantalla para la vista previa, que se arma mientras se escribe
 * sin ir al servidor. Una sola función para los dos es la garantía de que lo
 * que se ve en la vista previa es lo que llega.
 */

export type ContenidoMensaje = {
  asunto: string;
  /** El título grande del mail. Vacío usa el asunto. */
  titulo: string;
  /** Párrafos separados por una línea en blanco. */
  mensaje: string;
  /** Si lleva el botón al plan de pagos de cada familia. */
  boton: boolean;
};

/** Lo que se puede escribir entre llaves y se reemplaza por familia. */
export const VARIABLES_MENSAJE = [
  { clave: "alumno", ayuda: "nombre del alumno" },
  { clave: "curso", ayuda: "nombre del curso" },
] as const;

export const TEXTO_BOTON = "Ver mi plan de pagos";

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

  const texto = [
    "Hola,",
    "",
    parrafos.join("\n\n"),
    ...(boton ? ["", `${boton.texto}: ${boton.url}`] : []),
    "",
    "Halley Audiovisual",
  ].join("\n");

  const html = plantillaEmail({
    preheader: (parrafos[0] ?? asunto).slice(0, 140),
    titulo,
    saludo: "Hola,",
    parrafos,
    boton,
  });

  return { asunto, texto, html };
}
