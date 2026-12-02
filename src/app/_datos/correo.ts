/**
 * Datos del correo que necesitan las dos puntas: el servidor para medir y el
 * panel para dibujar el desplegable. Vive acá y no en `~/server` por lo mismo
 * que `ajustes.ts`: importarlo desde el cliente no tiene que arrastrar Prisma.
 */

/**
 * Los planes de envío de Resend.
 *
 * Son datos del proveedor: cambian el día que Resend cambia sus precios, no
 * por temporada. `dia` nulo es sin tope diario, que es lo que tienen todos los
 * planes pagos; el gratuito es el único que corta por día.
 */
export const PLANES_RESEND = [
  { valor: "gratis", etiqueta: "Gratis", mes: 3_000, dia: 100 },
  { valor: "pro", etiqueta: "Pro · 50.000 por mes", mes: 50_000, dia: null },
  {
    valor: "pro100",
    etiqueta: "Pro · 100.000 por mes",
    mes: 100_000,
    dia: null,
  },
  {
    valor: "scale",
    etiqueta: "Scale · 100.000 por mes",
    mes: 100_000,
    dia: null,
  },
] as const;

export type PlanResend = (typeof PLANES_RESEND)[number]["valor"];

export function planResend(valor: string | null | undefined) {
  return PLANES_RESEND.find((p) => p.valor === valor) ?? PLANES_RESEND[0];
}

/**
 * Con qué empieza el error de un correo que frenó Halley antes de mandarlo.
 * La bandeja lo usa para no decir "Resend rechazó" de algo que Resend nunca vio.
 */
export const FRENADO = "No salió";

/** El dominio de "Nombre <x@dominio>" o de "x@dominio". */
export function dominioDelRemitente(remitente: string) {
  return /@([^>\s]+)>?\s*$/.exec(remitente)?.[1]?.toLowerCase() ?? "";
}

export function frenadoPorHalley(error: string) {
  return error.startsWith(FRENADO);
}

/**
 * Los mails que tienen muestra para "Probar plantillas". No son todos: el
 * pedido de valoración, el pago incompleto y el mensaje del admin no tienen,
 * y ofrecerlos daba un error al mandar.
 */
export const TIPOS_MUESTRA = [
  { valor: "INVITACION", etiqueta: "Invitación" },
  { valor: "ACCESO", etiqueta: "Link de acceso" },
  { valor: "CONFIRMACION_PADRE", etiqueta: "Confirmación de pago" },
  { valor: "PLAN_TERMINADO", etiqueta: "Plan terminado" },
  { valor: "RECORDATORIO", etiqueta: "Recordatorio" },
  { valor: "AVISO_ADMIN", etiqueta: "Aviso a Halley" },
  { valor: "PRESUPUESTO", etiqueta: "Copia de presupuesto" },
] as const;

/** Cómo se llama cada tipo de mail en el panel. */
export const ROTULO_NOTIFICACION = {
  INVITACION: "Invitación",
  ACCESO: "Link de acceso",
  CONFIRMACION_PADRE: "Confirmación",
  AVISO_ADMIN: "Aviso a Halley",
  RECORDATORIO: "Recordatorio",
  PAGO_PARCIAL: "Pago incompleto",
  PLAN_TERMINADO: "Plan terminado",
  PRESUPUESTO: "Presupuesto",
  VALORACION: "Pedido de valoración",
  MENSAJE: "Mensaje",
} as const;

/** El último estado de un mail según Resend, dicho para el panel. */
export const ESTADO_RESEND: Record<string, string> = {
  queued: "En cola",
  scheduled: "Programado",
  sent: "Enviado, sin confirmación",
  delivered: "Entregado",
  delivery_delayed: "Demorado",
  bounced: "Rebotó",
  complained: "Marcado como spam",
  suppressed: "Bloqueado por Resend",
  canceled: "Cancelado",
  failed: "Falló",
  opened: "Abierto",
  clicked: "Con clic",
};
