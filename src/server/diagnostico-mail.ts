import "server-only";

import { FRENADO } from "~/app/_datos/correo";
import { fecha, fechaHora } from "~/lib/format";
import { db } from "./db";
import { clienteResend, emailHabilitado } from "./email";

/**
 * Por qué no le llegó un mail a una familia.
 *
 * La pregunta llega así: "a la mamá de Fulano no le llegó". La respuesta
 * estaba repartida en tres lugares que el panel no juntaba: lo que anotó
 * Halley al mandar (si lo frenó, si Resend lo rechazó), lo que contaron los
 * avisos de entrega, y lo que sabe Resend del mail, que es lo único que existe
 * mientras los avisos no estén conectados. Esto junta los tres y lo dice en
 * una frase, con qué hacer.
 *
 * "Entregado" no es "en la bandeja de entrada": quiere decir que el servidor
 * de la familia lo aceptó. Si después lo mandó a Spam, eso no lo sabe nadie
 * más que la familia, y el panel lo dice así.
 */

export type Rebote = {
  tipo: string | null;
  subtipo: string | null;
  mensaje: string | null;
  codigo: string | null;
};

export type Hechos = {
  /** El tipo de mail: decide si se puede volver a mandar desde el panel. */
  tipo: string;
  enviando: boolean;
  errorEnvio: string | null;
  canceladaEl: Date | null;
  programadaPara: Date | null;
  enviadoEl: Date | null;
  entregadoEl: Date | null;
  rebotadoEl: Date | null;
  quejaEl: Date | null;
  detalleEntrega: string | null;
  /** Lo que dice Resend, si se pudo preguntar. */
  resend: { estado: string; rebote: Rebote | null } | null;
  bloqueo: { motivo: string; desde: Date } | null;
  ahora: Date;
};

export type Razon = {
  /** true llegó al servidor de la familia; false no; null todavía no se sabe. */
  llego: boolean | null;
  tono: "bien" | "espera" | "mal" | "neutro";
  titulo: string;
  explicacion: string;
  queHacer: string[];
};

const CORREGIR =
  "Pedirle a la familia el mail correcto (por WhatsApp) y cambiarlo en la ficha del alumno, en Acciones.";
/** Marca: se reemplaza por cómo se vuelve a mandar ese tipo de mail, o se va. */
const REENVIAR = "§reenviar";

/**
 * Cómo se vuelve a mandar cada tipo, si se puede. Un comprobante o el aviso de
 * plan terminado no tienen botón: salen solos con el pago que los dispara.
 */
function comoReenviar(tipo: string) {
  switch (tipo) {
    case "INVITACION":
      return "Después, volver a invitar desde la ficha del alumno, en Acciones.";
    case "RECORDATORIO":
      return "Después, volver a recordar desde la ficha del alumno, en Acciones.";
    case "VALORACION":
      return "Después, volver a pedir la valoración desde la ficha del alumno, en Acciones.";
    case "ACCESO":
      return "La familia puede pedir otro link desde la página para entrar.";
    default:
      return null;
  }
}

/** La traducción, sin base ni red: se prueba sola. */
export function razonDeEntrega(h: Hechos): Razon {
  const r = razonBase(h);
  return {
    ...r,
    queHacer: r.queHacer.flatMap((q) =>
      q === REENVIAR ? (comoReenviar(h.tipo) ?? []) : [q],
    ),
  };
}

function razonBase(h: Hechos): Razon {
  const estado = h.resend?.estado ?? null;

  if (h.errorEnvio?.startsWith(FRENADO)) {
    const e = h.errorEnvio;
    if (/no recibe correo/.test(e)) {
      return {
        llego: false,
        tono: "mal",
        titulo: "La dirección tiene un dominio que no existe",
        explicacion: `${e.replace(`${FRENADO}: `, "")} Halley no lo mandó para no sumar un rebote.`,
        queHacer: [CORREGIR, REENVIAR],
      };
    }
    if (/rebotó/.test(e)) {
      return {
        llego: false,
        tono: "mal",
        titulo: "La dirección rebotó antes y está bloqueada",
        explicacion: `${e.replace(`${FRENADO}: `, "")} Halley no le vuelve a escribir para no sumar rebotes.`,
        queHacer: [
          CORREGIR,
          "Si la familia asegura que la dirección funciona, desbloquearla acá abajo.",
        ],
      };
    }
    if (/spam/.test(e)) {
      return {
        llego: false,
        tono: "mal",
        titulo: "La familia marcó un mail de Halley como spam",
        explicacion: e.replace(`${FRENADO}: `, ""),
        queHacer: [
          "Si fue sin querer y quiere volver a recibir recordatorios, desbloquear la dirección acá abajo.",
        ],
      };
    }
    if (/30 días/.test(e)) {
      return {
        llego: false,
        tono: "mal",
        titulo: "La cola de envíos estaba llena",
        explicacion: e.replace(`${FRENADO}: `, ""),
        queHacer: [
          "Subir el ritmo en Dominios y entrega, o mandarlo de nuevo más adelante.",
        ],
      };
    }
    return {
      llego: false,
      tono: "mal",
      titulo: "Halley no lo mandó",
      explicacion: e.replace(`${FRENADO}: `, ""),
      queHacer: [CORREGIR],
    };
  }

  if (h.errorEnvio) {
    return {
      llego: false,
      tono: "mal",
      titulo: "Resend no lo aceptó",
      explicacion: `Al mandarlo, Resend contestó: ${h.errorEnvio}`,
      queHacer: [
        "Si habla del cupo, revisar el plan de Resend arriba de la Bandeja.",
        REENVIAR,
      ],
    };
  }

  if (h.canceladaEl || estado === "canceled") {
    return {
      llego: false,
      tono: "neutro",
      titulo: "Se canceló antes de salir",
      explicacion: `Estaba en la cola de envíos y se canceló${h.canceladaEl ? ` el ${fechaHora(h.canceladaEl)}` : ""}. Pasa con los recordatorios cuando la familia paga antes de que salgan, o cuando se cancela la cola desde la Bandeja.`,
      queHacer: [],
    };
  }

  if (
    (h.programadaPara && h.programadaPara > h.ahora) ||
    estado === "scheduled"
  ) {
    return {
      llego: null,
      tono: "espera",
      titulo: "Todavía no salió",
      explicacion: h.programadaPara
        ? `Es parte de un envío en masa y sale el ${fechaHora(h.programadaPara)}, con el ritmo de Dominios y entrega.`
        : "Está programado en Resend y todavía no llegó su hora.",
      queHacer: [],
    };
  }

  if (!h.enviadoEl && !h.resend) {
    return h.enviando
      ? {
          llego: null,
          tono: "espera",
          titulo: "Todavía no se mandó",
          explicacion: "Quedó registrado pero Resend no confirmó que lo recibió.",
          queHacer: ["Volver a mirar en unos minutos."],
        }
      : {
          llego: false,
          tono: "neutro",
          titulo: "El envío de mails está apagado",
          explicacion:
            "Con EMAIL_MODE=bandeja los mails quedan registrados acá pero no salen a internet.",
          queHacer: [],
        };
  }

  if (estado === "complained" || h.quejaEl) {
    return {
      llego: true,
      tono: "mal",
      titulo: "Llegó, y la familia lo marcó como spam",
      explicacion:
        "Desde ahí no se le mandan más invitaciones ni recordatorios. Los links para entrar y los comprobantes sí, porque los pide ella.",
      queHacer: [
        "Si fue sin querer, desbloquear la dirección acá abajo.",
      ],
    };
  }

  if (estado === "bounced" || (!estado && h.rebotadoEl)) {
    return razonDeRebote(h);
  }

  if (estado === "suppressed") {
    return {
      llego: false,
      tono: "mal",
      titulo: "Resend no lo mandó: la dirección está en su lista de bloqueo",
      explicacion:
        "Resend deja de escribirle a una dirección que rebotó o marcó spam antes, para cuidar la cuenta. Este mail ni salió.",
      queHacer: [
        CORREGIR,
        "Si la familia asegura que funciona, desbloquearla acá abajo: también la saca de la lista de Resend.",
      ],
    };
  }

  if (estado === "delivery_delayed") {
    return {
      llego: null,
      tono: "espera",
      titulo: "Todavía se está intentando entregar",
      explicacion:
        "El servidor de la familia no lo aceptó al primer intento. Resend reintenta solo durante unas horas.",
      queHacer: ["Volver a mirar más tarde."],
    };
  }

  if (estado === "failed") {
    return {
      llego: false,
      tono: "mal",
      titulo: "Resend no pudo mandarlo",
      explicacion: "Resend lo aceptó pero falló al mandarlo.",
      queHacer: [REENVIAR],
    };
  }

  if (
    estado === "delivered" ||
    estado === "opened" ||
    estado === "clicked" ||
    (!estado && h.entregadoEl)
  ) {
    return {
      llego: true,
      tono: "bien",
      titulo: "Llegó al servidor de la familia",
      explicacion:
        "Gmail, Hotmail o el que sea lo aceptó. Si la familia no lo ve, lo más probable es que esté en Spam o en Promociones: eso no se puede saber desde acá.",
      queHacer: [
        "Pedirle que busque «Halley» en Spam y en Promociones.",
        "Si está ahí, que lo marque como «No es spam»: ayuda a que los próximos lleguen bien.",
      ],
    };
  }

  if (estado === "sent" || estado === "queued") {
    return {
      llego: null,
      tono: "espera",
      titulo: "Salió, todavía sin confirmación",
      explicacion:
        "Resend lo mandó y el servidor de la familia todavía no confirmó que lo recibió. Suele tardar segundos.",
      queHacer: ["Volver a mirar en unos minutos."],
    };
  }

  return {
    llego: null,
    tono: "espera",
    titulo: "Salió, pero no se sabe si llegó",
    explicacion:
      "No se pudo preguntarle a Resend y los avisos de entrega no están conectados. Con ellos, este estado se sabría solo.",
    queHacer: ["Conectar los avisos de entrega en Dominios y entrega."],
  };
}

function razonDeRebote(h: Hechos): Razon {
  const r = h.resend?.rebote ?? null;
  const yaBloqueada = h.bloqueo?.motivo === "rebote";
  const textoCrudo = `${r?.codigo ?? ""} ${r?.mensaje ?? ""} ${h.detalleEntrega ?? ""}`;

  if (r?.subtipo === "MailboxFull") {
    return {
      llego: false,
      tono: "mal",
      titulo: "La casilla de la familia está llena",
      explicacion:
        "El mail no entró porque la casilla no tiene espacio. La dirección existe: si la liberan, vuelve a recibir. Por eso no se bloquea.",
      queHacer: [
        "Avisarle a la familia que libere espacio o que pase otro mail.",
        REENVIAR,
      ],
    };
  }

  if (r?.tipo === "Permanent") {
    const noExiste = /5\.1\.1|does not exist|unavailable|no such user|unknown user/i.test(
      textoCrudo,
    );
    return {
      llego: false,
      tono: "mal",
      titulo: noExiste
        ? "La dirección no existe"
        : "El servidor de la familia lo rechazó para siempre",
      explicacion: `${noExiste ? "El proveedor contestó que esa cuenta no existe. Suele ser un error de tipeo." : "El proveedor lo rechazó como definitivo."} ${yaBloqueada ? "La dirección ya está bloqueada: no se le vuelve a escribir." : "Conviene no volver a mandarle hasta corregirla."}`,
      queHacer: [CORREGIR, REENVIAR],
    };
  }

  if (r?.tipo === "Transient") {
    return {
      llego: false,
      tono: "mal",
      titulo: "El proveedor lo rechazó por ahora",
      explicacion:
        "Fue un rechazo temporal, sin motivo claro. Pasa sobre todo con Hotmail y Outlook. La dirección puede estar bien.",
      queHacer: [
        REENVIAR,
        "Si rebota otra vez, pedirle a la familia otro mail (mejor uno de Gmail).",
      ],
    };
  }

  return {
    llego: false,
    tono: "mal",
    titulo: "Rebotó",
    explicacion: h.detalleEntrega ?? r?.mensaje ?? "El servidor de la familia lo devolvió.",
    queHacer: [CORREGIR, REENVIAR],
  };
}

function normalizarRebote(crudo: unknown): Rebote | null {
  if (!crudo || typeof crudo !== "object") return null;
  const b = crudo as Record<string, unknown>;
  const texto = (v: unknown) =>
    typeof v === "string" ? v : Array.isArray(v) ? v.join(" ") : null;
  return {
    tipo: texto(b.type),
    subtipo: texto(b.subType ?? b.sub_type),
    mensaje: texto(b.message),
    codigo: texto(b.diagnosticCode ?? b.diagnostic_code),
  };
}

/** Todo lo que el modal necesita de un mail. */
export async function diagnosticarNotificacion(id: string) {
  const n = await db.notificacion.findUnique({
    where: { id },
    include: {
      alumno: { select: { id: true, nombre: true, grupoId: true } },
    },
  });
  if (!n) return null;

  const bloqueo = await db.direccionBloqueada.findUnique({
    where: { email: n.destinatario.trim().toLowerCase() },
  });

  // Resend se consulta en el momento: es la única fuente mientras los avisos
  // de entrega no estén conectados, y la más fresca cuando sí lo están.
  let resend: Hechos["resend"] = null;
  let resendFallo: string | null = null;
  const api = n.resendId ? clienteResend() : null;
  if (n.resendId && api) {
    try {
      const { data, error } = await api.emails.get(n.resendId);
      if (data) {
        resend = {
          estado: data.last_event,
          rebote: normalizarRebote((data as unknown as { bounce?: unknown }).bounce),
        };
      } else {
        resendFallo = error?.message ?? "Resend no contestó";
      }
    } catch {
      resendFallo = "Resend no contestó";
    }
  }

  const razon = razonDeEntrega({
    tipo: n.tipo,
    enviando: emailHabilitado,
    errorEnvio: n.errorEnvio,
    canceladaEl: n.canceladaEl,
    programadaPara: n.programadaPara,
    enviadoEl: n.enviadoEl,
    entregadoEl: n.entregadoEl,
    rebotadoEl: n.rebotadoEl,
    quejaEl: n.quejaEl,
    detalleEntrega: n.detalleEntrega,
    resend,
    bloqueo: bloqueo ? { motivo: bloqueo.motivo, desde: bloqueo.creadoEn } : null,
    ahora: new Date(),
  });

  return {
    id: n.id,
    tipo: n.tipo,
    asunto: n.asunto,
    destinatario: n.destinatario,
    remitente: n.remitente,
    creadoEn: n.creadoEn,
    programadaPara: n.programadaPara,
    enviadoEl: n.enviadoEl,
    alumno: n.alumno,
    razon,
    resend: {
      consultado: !!resend,
      estado: resend?.estado ?? null,
      fallo: resendFallo,
    },
    detalleTecnico: resend?.rebote?.codigo ?? resend?.rebote?.mensaje ?? n.detalleEntrega,
    bloqueo: bloqueo
      ? {
          email: bloqueo.email,
          motivo: bloqueo.motivo,
          desde: fecha(bloqueo.creadoEn),
        }
      : null,
  };
}
