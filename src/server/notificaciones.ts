import type { TipoNotificacion } from "../../generated/prisma";
import { FRENADO } from "~/app/_datos/correo";
import { env } from "~/env";
import { contacto } from "./ajustes";
import { fecha, pesos } from "~/lib/format";
import { armarMensaje, type ContenidoMensaje } from "~/lib/mensaje";
import { linkAlumno, linkRegistroAlumno } from "./dominio";
import { db } from "./db";
import { clienteResend, emailHabilitado, enviarEmail } from "./email";
import { plantillaEmail } from "./email-plantilla";
import { motivoParaNoMandar, remitentePara } from "./entrega";
import { seccionInstagram, textoInstagram } from "./instagram";
import { turnoMasivo } from "./ritmo";
import { render, textosDe } from "./plantillas";

/**
 * Capa de notificaciones. Todo mensaje se registra primero en la tabla
 * `Notificacion` — eso es la bandeja del panel y el historial de lo que se le
 * dijo a cada familia — y recién después, si `EMAIL_MODE=resend`, sale por
 * Resend. Con `EMAIL_MODE=bandeja` (el modo de la demo) no sale nada.
 *
 * El envío nunca tumba la operación que lo disparó: si Resend falla, el pago ya
 * quedó registrado y el error se guarda para verlo en el panel y reintentar.
 */

type Alumno = { id: string; nombre: string; token: string; alias: string };
type Grupo = { id: string; nombre: string; subtitulo: string; slug: string };

/**
 * La casilla de Halley para los avisos.
 *
 * Sale del panel y no de la variable de entorno, para que puedan cambiarla
 * sin un deploy. La variable queda de respaldo para cuando no la tocaron.
 */
export async function casillaDeAvisos() {
  const { mailAvisos } = await contacto();
  return mailAvisos || env.ADMIN_EMAIL;
}

async function entregar(
  data: {
    // El enum de la base y no una copia escrita a mano: la copia se olvida de
    // crecer cuando aparece un tipo nuevo, y el error sale lejos de acá.
    tipo: TipoNotificacion;
    destinatario: string;
    asunto: string;
    cuerpo: string;
    alumnoId?: string;
    grupoId?: string;
  },
  /** La cara HTML. El texto de `cuerpo` queda de fallback y de registro. */
  html?: string,
  /**
   * Si es parte de un envío en masa. Ahí el correo no sale en el momento sino
   * en el turno que le da el ritmo (ver `ritmo.ts`).
   */
  opciones: { enMasa?: boolean } = {},
) {
  const remitente = await remitentePara(data.tipo);
  if (!emailHabilitado) {
    return db.notificacion.create({ data: { ...data, remitente } });
  }

  // Queda registrado igual, con el motivo: la bandeja es el historial de lo que
  // se le quiso decir a cada familia, y un correo que no salió es justo el que
  // hay que poder encontrar.
  let motivo = await motivoParaNoMandar(data.destinatario, data.tipo);

  // El turno se pide con el destinatario ya aprobado: uno que no va a salir
  // no tiene por qué ocupar una hora de la cola.
  const programadaPara =
    opciones.enMasa && !motivo ? await turnoMasivo(remitente) : null;
  if (programadaPara && programadaPara.getTime() - Date.now() > 29 * DIA) {
    motivo = `${FRENADO}: la cola de envíos en masa ya pasa los 30 días que Resend permite programar. Subí el ritmo o mandalo más adelante.`;
  }

  const notificacion = await db.notificacion.create({
    data: {
      ...data,
      remitente,
      programadaPara: motivo ? null : programadaPara,
      errorEnvio: motivo,
    },
  });
  if (motivo) return notificacion;

  const resultado = await enviarEmail({
    de: remitente,
    para: data.destinatario,
    asunto: data.asunto,
    texto: data.cuerpo,
    html,
    // Un turno de acá a un minuto sale directo: programarlo no espacia nada.
    programadaPara:
      programadaPara && programadaPara.getTime() - Date.now() > 60_000
        ? programadaPara
        : undefined,
  });

  return db.notificacion.update({
    where: { id: notificacion.id },
    data: resultado.ok
      ? { enviadoEl: new Date(), resendId: resultado.id }
      : { errorEnvio: resultado.error },
  });
}

const DIA = 86_400_000;

/**
 * Cancela en Resend correos programados que todavía no salieron.
 *
 * Si Resend no deja cancelar uno es porque ya llegó su hora y salió: se deja
 * como está, porque eso es lo que pasó.
 */
export async function cancelarProgramadas(
  lista: { id: string; resendId: string | null }[],
) {
  const api = clienteResend();
  if (!api) return 0;
  let canceladas = 0;
  for (const n of lista) {
    if (!n.resendId) continue;
    const { error } = await api.emails.cancel(n.resendId);
    if (error) continue;
    await db.notificacion.update({
      where: { id: n.id },
      data: { canceladaEl: new Date() },
    });
    canceladas += 1;
  }
  return canceladas;
}

/**
 * Los recordatorios en cola de un alumno que acaba de pagar.
 *
 * Es el costo de mandar con ritmo: un recordatorio programado para las cuatro
 * de la tarde le llegaría a la familia que pagó al mediodía, diciéndole que
 * debe lo que ya pagó. Se cancelan todos los suyos y no sólo los de la cuota
 * que pagó: el monto que dicen se calculó antes del pago y ya no es el que es.
 *
 * Nunca hace fallar al pago que lo dispara.
 */
export async function cancelarRecordatoriosProgramados(alumnoId: string) {
  try {
    const pendientes = await db.notificacion.findMany({
      where: {
        alumnoId,
        tipo: "RECORDATORIO",
        programadaPara: { gt: new Date(Date.now() + 30_000) },
        canceladaEl: null,
        errorEnvio: null,
      },
      select: { id: true, resendId: true },
    });
    return await cancelarProgramadas(pendientes);
  } catch (error) {
    console.error("[ritmo] no se pudieron cancelar recordatorios:", error);
    return 0;
  }
}

const firma = ["", "Halley Audiovisual"];

/**
 * "la cuota 4", o "las cuotas 4, 5 y 6".
 *
 * Un pago puede saldar varias cuotas de una: la familia que se pone al día con
 * tres meses juntos hace un solo pago. El comprobante tiene que nombrar las
 * tres, porque un comprobante que dice "cuota 4" por una plata que cerró tres
 * no coincide con lo que se pagó, y es el papel al que la familia va a volver
 * si algo no cierra.
 */
function fraseCuotas(numeros: number[]) {
  const todas = [...numeros].sort((a, b) => a - b);
  if (todas.length === 0) return "tu plan";
  if (todas.length === 1) return `la cuota ${todas[0]}`;
  return `las cuotas ${todas.slice(0, -1).join(", ")} y ${todas.at(-1)}`;
}

/**
 * El pedido de valoración, con su link.
 *
 * Sale a la familia después del servicio. El link vive en la fila de la
 * valoración y lo arma quien la pidió; acá sólo se manda.
 */
export async function notificarValoracion({
  alumno,
  grupo,
  email,
  link,
}: {
  alumno: Alumno;
  grupo: Grupo;
  email: string;
  link: string;
}) {
  const t = await textosDe("valoracion");
  const ig = await seccionInstagram("valoracion");
  const con = (texto: string) =>
    render(texto, { alumno: alumno.nombre, grupo: grupo.nombre });
  return entregar(
    {
      tipo: "VALORACION",
      destinatario: email,
      asunto: con(t.asunto),
      cuerpo: [
        "Hola,",
        "",
        con(t.parrafo),
        "",
        `Dejá tu valoración acá: ${link}`,
        ...(t.nota ? ["", con(t.nota)] : []),
        ...textoInstagram(ig),
        ...firma,
      ].join("\n"),
      alumnoId: alumno.id,
      grupoId: grupo.id,
    },
    plantillaEmail({
      preheader: `Contanos cómo la pasaron en el evento de ${alumno.nombre}.`,
      titulo: con(t.titulo),
      saludo: "Hola,",
      parrafos: [con(t.parrafo)],
      boton: { texto: "Dejar mi valoración", url: link },
      nota: t.nota ? con(t.nota) : undefined,
      instagram: ig,
    }),
  );
}

/**
 * Un mensaje que escribió el admin para los cursos de un colegio.
 *
 * Sale siempre con el ritmo de los envíos en masa: es el mismo tipo de correo
 * que una invitación a un colegio entero, y le pasan las mismas cosas si sale
 * de golpe. A quien marcó un correo como spam no le llega.
 */
export async function notificarMensaje(
  { alumno, grupo, email }: { alumno: Alumno; grupo: Grupo; email: string },
  contenido: ContenidoMensaje,
) {
  const m = armarMensaje(
    contenido,
    { alumno: alumno.nombre, curso: grupo.nombre },
    linkAlumno(alumno.token),
  );
  return entregar(
    {
      tipo: "MENSAJE",
      destinatario: email,
      asunto: m.asunto,
      cuerpo: m.texto,
      alumnoId: alumno.id,
      grupoId: grupo.id,
    },
    m.html,
    { enMasa: true },
  );
}

/** Invitación a registrarse en el grupo. */
export async function notificarInvitacion(
  { alumno, grupo, email }: { alumno: Alumno; grupo: Grupo; email: string },
  cuota: { numero: number; total: number; monto: number; venceEl: Date } | null,
  opciones: { enMasa?: boolean } = {},
) {
  const registro = linkRegistroAlumno(grupo.slug, alumno.id);

  const t = await textosDe("invitacion");
  // Sin cuota cargada las variables del plan quedan en blanco en vez de dejar
  // el `{monto}` crudo en el mail. El texto de fábrica no las usa, pero nada
  // impide que alguien las agregue desde el panel.
  const vars = {
    alumno: alumno.nombre,
    grupo: grupo.nombre,
    cuota: cuota ? String(cuota.numero) : "",
    total: cuota ? String(cuota.total) : "",
    monto: cuota ? pesos(cuota.monto) : "",
    vence: cuota ? fecha(cuota.venceEl) : "",
  };
  const con = (texto: string) => render(texto, vars);

  return entregar(
    {
      tipo: "INVITACION",
      destinatario: email,
      asunto: con(t.asunto),
      cuerpo: [
        "Hola,",
        "",
        con(t.parrafo),
        ...(cuota
          ? [
              "",
              `Próxima cuota: ${cuota.numero} de ${cuota.total} — ${pesos(cuota.monto)}`,
              `Vence: ${fecha(cuota.venceEl)}`,
            ]
          : []),
        "",
        `Creá tu cuenta acá: ${registro}`,
        ...(t.nota ? ["", con(t.nota)] : []),
        "",
        `Si preferís no registrarte, este link te lleva directo al pago: ${linkAlumno(alumno.token)}`,
        ...firma,
      ].join("\n"),
      alumnoId: alumno.id,
      grupoId: grupo.id,
    },
    plantillaEmail({
      preheader: `Seguí los pagos de ${alumno.nombre} y accedé a la galería.`,
      titulo: con(t.titulo),
      saludo: "Hola,",
      parrafos: [con(t.parrafo)],
      destacado: cuota
        ? {
            rotulo: `Próxima cuota — ${cuota.numero} de ${cuota.total}`,
            valor: pesos(cuota.monto),
            pie: `Vence el ${fecha(cuota.venceEl)}`,
          }
        : undefined,
      boton: { texto: "Crear mi cuenta", url: registro },
      nota: `${con(t.nota)} Si preferís no registrarte, este link te lleva directo al pago: ${linkAlumno(alumno.token)}`.trim(),
    }),
    opciones,
  );
}

/** Magic link: entrar o registrarse. */
export async function notificarAcceso(
  email: string,
  url: string,
  minutos: number,
) {
  const t = await textosDe("acceso");

  return entregar(
    {
      tipo: "ACCESO",
      destinatario: email,
      asunto: t.asunto,
      cuerpo: [
        "Hola,",
        "",
        t.parrafo,
        "",
        url,
        "",
        `Vence en ${minutos} minutos y sirve una sola vez.`,
        ...(t.nota ? ["", t.nota] : []),
        ...firma,
      ].join("\n"),
    },
    plantillaEmail({
      preheader:
        "Tu link de acceso a Halley. Vence en un rato y sirve una vez.",
      titulo: t.titulo,
      saludo: "Hola,",
      parrafos: [t.parrafo],
      boton: { texto: "Entrar", url },
      // Los minutos los pone el sistema y no el texto: si el día de mañana el
      // enlace dura otra cosa, un texto editado a mano diría treinta para
      // siempre.
      nota: `El link vence en ${minutos} minutos y sirve una sola vez. ${t.nota}`.trim(),
    }),
  );
}

export async function notificarPagoRecibido(
  { alumno, grupo, emails }: { alumno: Alumno; grupo: Grupo; emails: string[] },
  pago: { monto: number; cuotas: number[]; deuda: number },
  /**
   * El aviso a Halley. Se apaga cuando el pago lo cargó el propio
   * administrador: mandarle un mail contándole algo que acaba de escribir él
   * mismo no le informa nada y le llena la casilla.
   */
  opciones: { avisarAdmin?: boolean } = {},
) {
  const t = await textosDe("pagoRecibido");
  const ig = await seccionInstagram("pagoRecibido");
  const frase = fraseCuotas(pago.cuotas);
  const vars = {
    alumno: alumno.nombre,
    grupo: grupo.nombre,
    cuota: pago.cuotas.join(", "),
    cuotas: frase,
    monto: pesos(pago.monto),
  };
  const con = (texto: string) => render(texto, vars);

  for (const email of emails) {
    await entregar(
      {
        tipo: "CONFIRMACION_PADRE",
        destinatario: email,
        asunto: con(t.asunto),
        cuerpo: [
          "Hola,",
          "",
          con(t.parrafo),
          "",
          pago.deuda > 0
            ? `Saldo pendiente del plan: ${pesos(pago.deuda)}.`
            : "Con esto quedás al día con todo el plan.",
          ...(t.nota ? ["", con(t.nota)] : []),
          ...textoInstagram(ig),
          ...firma,
        ].join("\n"),
        alumnoId: alumno.id,
        grupoId: grupo.id,
      },
      plantillaEmail({
        preheader: `Acreditamos ${pesos(pago.monto)} de ${frase} de ${alumno.nombre}.`,
        titulo: con(t.titulo),
        saludo: "Hola,",
        parrafos: [con(t.parrafo)],
        destacado: {
          rotulo: "Pago acreditado",
          valor: pesos(pago.monto),
          pie:
            pago.deuda > 0
              ? `Saldo pendiente del plan: ${pesos(pago.deuda)}`
              : "Con esto quedás al día con todo el plan.",
        },
        boton: { texto: "Ver el estado", url: linkAlumno(alumno.token) },
        instagram: ig,
      }),
    );
  }

  if (opciones.avisarAdmin === false) return;

  return entregar(
    {
      tipo: "AVISO_ADMIN",
      destinatario: await casillaDeAvisos(),
      asunto: `Pago recibido — ${alumno.nombre} (${grupo.subtitulo})`,
      cuerpo: [
        `Se acreditaron ${pesos(pago.monto)} de ${alumno.nombre}, ${frase}.`,
        "",
        `Grupo: ${grupo.nombre}`,
        `Alias: ${alumno.alias}`,
        pago.deuda > 0
          ? `Saldo del plan: ${pesos(pago.deuda)}`
          : "Plan completo.",
      ].join("\n"),
      alumnoId: alumno.id,
      grupoId: grupo.id,
    },
    plantillaEmail({
      preheader: `${pesos(pago.monto)} de ${alumno.nombre} — ${grupo.subtitulo}.`,
      titulo: "Pago recibido",
      parrafos: [
        `Se acreditó un pago de ${alumno.nombre}, ${frase}.`,
        `Grupo: ${grupo.nombre} · Alias: ${alumno.alias}`,
      ],
      destacado: {
        rotulo: "Acreditado",
        valor: pesos(pago.monto),
        pie:
          pago.deuda > 0
            ? `Saldo del plan: ${pesos(pago.deuda)}`
            : "Plan completo",
      },
    }),
  );
}

/**
 * La familia terminó de pagar todo el plan.
 *
 * Es el único momento del circuito que se cerraba sin decir nada. La familia
 * pagaba la última cuota y, con suerte, recibía el comprobante de ese pago como
 * si fuera uno más; el que había pagado en efectivo en la oficina no recibía ni
 * eso. El final de una relación de ocho o doce meses terminaba en silencio.
 *
 * Sale en lugar del comprobante de ese pago y no además: dos mails al mismo
 * tiempo sobre la misma plata son uno de más, y éste dice todo lo que decía el
 * otro. Por eso lleva adentro el monto del pago que cerró el plan.
 *
 * Sale una sola vez por alumno. Quién decide eso es `cierreAvisadoEl`, no esta
 * función: acá el estado de pago no está guardado y "ya no debe nada" vuelve a
 * ser verdad cada vez que alguien lo pregunta.
 */
export async function notificarPlanTerminado(
  { alumno, grupo, emails }: { alumno: Alumno; grupo: Grupo; emails: string[] },
  plan: { cuotas: number; pagado: number; ultimoPago: number },
) {
  const t = await textosDe("planTerminado");
  const ig = await seccionInstagram("planTerminado");
  const vars = {
    alumno: alumno.nombre,
    grupo: grupo.nombre,
    total: String(plan.cuotas),
    monto: pesos(plan.pagado),
  };
  const con = (texto: string) => render(texto, vars);

  for (const email of emails) {
    await entregar(
      {
        tipo: "PLAN_TERMINADO",
        destinatario: email,
        asunto: con(t.asunto),
        cuerpo: [
          "Hola,",
          "",
          con(t.parrafo),
          "",
          `Último pago acreditado: ${pesos(plan.ultimoPago)}.`,
          `Total pagado: ${pesos(plan.pagado)} en ${plan.cuotas} cuotas.`,
          "",
          `Podés ver el detalle acá: ${linkAlumno(alumno.token)}`,
          ...(t.nota ? ["", con(t.nota)] : []),
          ...textoInstagram(ig),
          ...firma,
        ].join("\n"),
        alumnoId: alumno.id,
        grupoId: grupo.id,
      },
      plantillaEmail({
        preheader: `${alumno.nombre} terminó de pagar las ${plan.cuotas} cuotas.`,
        titulo: con(t.titulo),
        saludo: "Hola,",
        parrafos: [con(t.parrafo)],
        destacado: {
          rotulo: "Plan completo",
          valor: pesos(plan.pagado),
          pie: `${plan.cuotas} cuota${plan.cuotas === 1 ? "" : "s"}, todas pagas · último pago ${pesos(plan.ultimoPago)}`,
        },
        boton: { texto: "Ver el detalle", url: linkAlumno(alumno.token) },
        nota: con(t.nota) || undefined,
        instagram: ig,
      }),
    );
  }

  // Éste sí le sirve a Halley aunque el pago lo haya cargado a mano: que una
  // familia termine es lo que habilita entregarle el material.
  return entregar(
    {
      tipo: "AVISO_ADMIN",
      destinatario: await casillaDeAvisos(),
      asunto: `Plan terminado — ${alumno.nombre} (${grupo.subtitulo})`,
      cuerpo: [
        `${alumno.nombre} terminó de pagar el plan: ${pesos(plan.pagado)} en ${plan.cuotas} cuotas.`,
        "",
        `Grupo: ${grupo.nombre}`,
        `Alias: ${alumno.alias}`,
      ].join("\n"),
      alumnoId: alumno.id,
      grupoId: grupo.id,
    },
    plantillaEmail({
      preheader: `${alumno.nombre} no debe nada — ${grupo.subtitulo}.`,
      titulo: "Plan terminado",
      parrafos: [
        `${alumno.nombre} terminó de pagar las ${plan.cuotas} cuotas del plan.`,
        `Grupo: ${grupo.nombre} · Alias: ${alumno.alias}`,
      ],
      destacado: {
        rotulo: "Total pagado",
        valor: pesos(plan.pagado),
        pie: "No queda saldo pendiente",
      },
    }),
  );
}

/**
 * La transferencia entró pero no alcanzó a completar la cuota.
 *
 * Es el hueco que dejaba el comprobante: sólo sale cuando una cuota se salda,
 * así que la familia que manda de menos —porque transfirió el monto pelado sin
 * el recargo, o porque redondeó para abajo— no recibía nada. Justo en el
 * momento en que algo salió mal, el sistema se quedaba callado y se enteraban
 * recién si entraban al panel por su cuenta.
 *
 * Dice lo que entró, lo que falta y de qué cuota, que es lo único que hace
 * falta para arreglarlo. El monto que falta sale del plan ya imputado, así que
 * lleva el recargo del día adentro: es lo que hay que transferir hoy, no lo que
 * se debía cuando venció.
 *
 * No existe el aviso espejo —el de la transferencia que se pasa y deja saldo a
 * favor— a propósito: ese caso no le pide nada a nadie.
 */
export async function notificarPagoParcial(
  { alumno, grupo, emails }: { alumno: Alumno; grupo: Grupo; emails: string[] },
  pago: { monto: number; cuota: number; falta: number },
) {
  const t = await textosDe("pagoParcial");
  const vars = {
    alumno: alumno.nombre,
    grupo: grupo.nombre,
    cuota: String(pago.cuota),
    monto: pesos(pago.monto),
    falta: pesos(pago.falta),
  };
  const con = (texto: string) => render(texto, vars);

  for (const email of emails) {
    await entregar(
      {
        tipo: "PAGO_PARCIAL",
        destinatario: email,
        asunto: con(t.asunto),
        cuerpo: [
          "Hola,",
          "",
          con(t.parrafo),
          "",
          `Podés transferir la diferencia acá: ${linkAlumno(alumno.token)}`,
          ...(t.nota ? ["", con(t.nota)] : []),
          ...firma,
        ].join("\n"),
        alumnoId: alumno.id,
        grupoId: grupo.id,
      },
      plantillaEmail({
        preheader: `Faltaron ${pesos(pago.falta)} para completar la cuota ${pago.cuota} de ${alumno.nombre}.`,
        titulo: con(t.titulo),
        saludo: "Hola,",
        parrafos: [con(t.parrafo)],
        destacado: {
          rotulo: `Falta de la cuota ${pago.cuota}`,
          valor: pesos(pago.falta),
          pie: "Es lo que hay que transferir para cerrarla",
          alerta: true,
        },
        boton: {
          texto: "Pagar la diferencia",
          url: linkAlumno(alumno.token),
        },
        nota: con(t.nota) || undefined,
      }),
    );
  }

  // Halley también se entera. Un pago que no cerró la cuota es de las pocas
  // cosas del circuito que necesitan que alguien haga algo después.
  return entregar(
    {
      tipo: "AVISO_ADMIN",
      destinatario: await casillaDeAvisos(),
      asunto: `Pago incompleto — ${alumno.nombre} (${grupo.subtitulo})`,
      cuerpo: [
        `${alumno.nombre} transfirió ${pesos(pago.monto)} para la cuota ${pago.cuota}, y faltaron ${pesos(pago.falta)}.`,
        "",
        `Grupo: ${grupo.nombre}`,
        `Alias: ${alumno.alias}`,
      ].join("\n"),
      alumnoId: alumno.id,
      grupoId: grupo.id,
    },
    plantillaEmail({
      preheader: `${alumno.nombre} quedó a ${pesos(pago.falta)} de cerrar la cuota ${pago.cuota}.`,
      titulo: "Pago incompleto",
      parrafos: [
        `${alumno.nombre} transfirió ${pesos(pago.monto)} para la cuota ${pago.cuota} y no alcanzó a cubrirla.`,
        `Grupo: ${grupo.nombre} · Alias: ${alumno.alias}`,
      ],
      destacado: {
        rotulo: "Falta",
        valor: pesos(pago.falta),
        pie: `De la cuota ${pago.cuota}`,
        alerta: true,
      },
    }),
  );
}

export async function notificarRecordatorio(
  { alumno, grupo, email }: { alumno: Alumno; grupo: Grupo; email: string },
  cuota: { numero: number; monto: number; venceEl: Date; vencida: boolean },
  opciones: { enMasa?: boolean } = {},
) {
  // Vencida y por vencer son dos plantillas y no una con un `if` adentro: son
  // dos mensajes distintos —uno avisa, el otro reclama— y Halley tiene que
  // poder darles tono distinto sin tocar el otro.
  const t = await textosDe(
    cuota.vencida ? "recordatorioVencida" : "recordatorio",
  );
  const vars = {
    alumno: alumno.nombre,
    grupo: grupo.nombre,
    cuota: String(cuota.numero),
    monto: pesos(cuota.monto),
    vence: fecha(cuota.venceEl),
  };
  const con = (texto: string) => render(texto, vars);

  return entregar(
    {
      tipo: "RECORDATORIO",
      destinatario: email,
      asunto: con(t.asunto),
      cuerpo: [
        "Hola,",
        "",
        con(t.parrafo),
        "",
        `Pagala acá: ${linkAlumno(alumno.token)}`,
        ...(t.nota ? ["", con(t.nota)] : []),
        ...firma,
      ].join("\n"),
      alumnoId: alumno.id,
      grupoId: grupo.id,
    },
    plantillaEmail({
      preheader: cuota.vencida
        ? `La cuota ${cuota.numero} de ${alumno.nombre} está vencida.`
        : `Se acerca el vencimiento de la cuota ${cuota.numero} de ${alumno.nombre}.`,
      titulo: con(t.titulo),
      saludo: "Hola,",
      parrafos: [con(t.parrafo)],
      destacado: {
        rotulo: `Cuota ${cuota.numero}`,
        valor: pesos(cuota.monto),
        pie: `${cuota.vencida ? "Venció el" : "Vence el"} ${fecha(cuota.venceEl)}`,
        alerta: cuota.vencida,
      },
      boton: { texto: "Pagar la cuota", url: linkAlumno(alumno.token) },
      nota: con(t.nota) || undefined,
    }),
    opciones,
  );
}

/**
 * La copia del presupuesto armado en el simulador.
 *
 * Va a alguien que todavía no es cliente: no hay alumno ni grupo del que
 * colgarla, así que es la única notificación que queda suelta en la bandeja. Se
 * manda sólo si lo pidió — el toggle del paso de contacto — y lo que lleva es el
 * código y el link, no el detalle completo: el detalle está del otro lado del
 * link, donde además se puede reeditar.
 */
export async function notificarPresupuesto({
  email,
  nombre,
  evento,
  codigo,
  total,
  reserva,
  url,
}: {
  email: string;
  nombre: string;
  /** Cómo se lo nombra: "tu boda", "tu quince". */
  evento: string;
  codigo: string;
  total: number;
  reserva: number;
  url: string;
}) {
  const primerNombre = nombre.trim().split(/\s+/)[0] ?? "";

  return entregar(
    {
      tipo: "PRESUPUESTO",
      destinatario: email,
      asunto: `Tu presupuesto — ${codigo}`,
      cuerpo: [
        `Hola${primerNombre ? ` ${primerNombre}` : ""},`,
        "",
        `Este es el presupuesto que armaste para ${evento}.`,
        "",
        `Código: ${codigo}`,
        `Total: ${pesos(total)}`,
        `Reserva para congelar el precio: ${pesos(reserva)}`,
        "",
        `Verlo o modificarlo: ${url}`,
        "",
        "El presupuesto queda guardado con ese código. Los valores se congelan al abonar la reserva.",
        ...firma,
      ].join("\n"),
    },
    plantillaEmail({
      preheader: `Tu presupuesto para ${evento}, con el código ${codigo}.`,
      titulo: "Tu presupuesto",
      saludo: `Hola${primerNombre ? ` ${primerNombre}` : ""},`,
      parrafos: [
        `Este es el presupuesto que armaste para ${evento}. Queda guardado con el código ${codigo}: con él lo podés volver a abrir, modificarlo o pasárnoslo por WhatsApp.`,
      ],
      destacado: {
        rotulo: "Total",
        valor: pesos(total),
        pie: `Reserva para congelar el precio: ${pesos(reserva)}`,
      },
      boton: { texto: "Ver mi presupuesto", url },
      nota: "Los valores quedan congelados al abonar la reserva. Si tenés dudas, respondé este correo.",
    }),
  );
}
