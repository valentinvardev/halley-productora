"use client";

import Link from "next/link";

import { useEffect, useState } from "react";

import {
  PLANES_RESEND,
  ROTULO_NOTIFICACION,
  TIPOS_MUESTRA,
  frenadoPorHalley,
} from "~/app/_datos/correo";
import { Ayuda } from "~/app/_components/ayuda";
import {
  IconoAlerta,
  IconoProbeta,
  IconoSobre,
} from "~/app/_components/iconos";
import {
  Boton,
  BotonTexto,
  Campo,
  Encabezado,
  Tag,
  Vacio,
} from "~/app/_components/ui";
import { fechaHora } from "~/lib/format";
import { Desplegable } from "~/app/_components/desplegable";
import { api } from "~/trpc/react";
import { EsqueletoBandeja } from "./esqueletos";
import { MensajesAColegios } from "./mensaje-colegio";
import { PorQueNoLlego } from "./por-que-no-llego";

const ROTULO = ROTULO_NOTIFICACION;

export function Bandeja() {
  /** Lo que se escribe en el buscador, y lo que se busca un instante después. */
  const [buscar, setBuscar] = useState("");
  const [buscando, setBuscando] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setBuscando(buscar.trim()), 300);
    return () => clearTimeout(t);
  }, [buscar]);
  // Desde la ficha del alumno se llega con ?buscar=<email>. Se lee de la URL
  // al montar y no con useSearchParams, que obliga a envolver la página en
  // Suspense para poder armarla.
  useEffect(() => {
    const inicial = new URLSearchParams(window.location.search).get("buscar");
    if (inicial) {
      setBuscar(inicial);
      setBuscando(inicial);
    }
  }, []);

  const { data: notificaciones, isLoading } = api.notificacion.listar.useQuery(
    { limite: 50, buscar: buscando || undefined },
    { refetchInterval: 3000 },
  );
  const { data: modo } = api.notificacion.modoEnvio.useQuery();
  const [abierta, setAbierta] = useState<string | null>(null);
  /** El mail cuyo "qué pasó" está abierto. */
  const [revisando, setRevisando] = useState<string | null>(null);

  return (
    <>
      <Encabezado
        eyebrow="Cobros — notificaciones"
        titulo="Bandeja de salida"
        bajada={
          modo?.enviando
            ? "Cada mensaje queda registrado acá y además sale por Resend. El estado del envío se ve en cada fila."
            : "Todo lo que el sistema enviaría por email. Con EMAIL_MODE=bandeja no sale nada a internet: los mensajes quedan registrados tal cual saldrían."
        }
        acciones={
          <>
            <Link
              href="/admin/notificaciones/correo"
              className="inline-flex items-center gap-2 border border-ink px-4 py-2.5 font-rotulo text-[12px] tracking-[0.06em] uppercase transition-colors hover:bg-ink hover:text-paper"
            >
              Dominios y entrega
            </Link>
            <Link
              href="/admin/notificaciones/textos"
              className="inline-flex items-center gap-2 border border-ink px-4 py-2.5 font-rotulo text-[12px] tracking-[0.06em] uppercase transition-colors hover:bg-ink hover:text-paper"
            >
              Editar los textos
            </Link>
          </>
        }
      />

      <UsoDeResend />

      <Cola />

      <MensajesAColegios />

      <ProbarPlantillas />

      <div className="mb-4 max-w-[420px]">
        <Campo
          label="Buscar"
          type="search"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Email de la familia o parte del asunto"
          hint={
            buscando
              ? "Se muestran los últimos 50 que coinciden."
              : "Para cuando una familia dice que no le llegó: buscá su email y abrí el mail."
          }
        />
      </div>

      {isLoading && <EsqueletoBandeja soloLista />}
      {!isLoading && notificaciones?.length === 0 && (
        <Vacio>
          {buscando
            ? `No hay mails que coincidan con "${buscando}".`
            : "Todavía no se disparó ninguna notificación"}
        </Vacio>
      )}

      <div className="border border-ink">
        {notificaciones?.map((n) => {
          const abierto = abierta === n.id;
          return (
            <div key={n.id} className="border-b border-gray-20 last:border-b-0">
              <button
                onClick={() => setAbierta(abierto ? null : n.id)}
                className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left hover:bg-paper-dim"
              >
                <Tag activo={n.tipo === "CONFIRMACION_PADRE"}>
                  {ROTULO[n.tipo]}
                </Tag>
                <span className="flex-1 text-[13.5px]">{n.asunto}</span>
                {n.errorEnvio ? (
                  <Ayuda texto={n.errorEnvio} lado="arriba" largo>
                    <span className="font-rotulo text-[11px] uppercase tracking-[0.06em] text-marca">
                      {frenadoPorHalley(n.errorEnvio)
                        ? "No salió"
                        : "Falló el envío"}
                    </span>
                  </Ayuda>
                ) : n.canceladaEl ? (
                  <span className="font-rotulo text-[11px] uppercase tracking-[0.06em] text-gray-45">
                    Cancelado
                  </span>
                ) : n.quejaEl ? (
                  <span className="font-rotulo text-[11px] uppercase tracking-[0.06em] text-marca">
                    Marcado como spam
                  </span>
                ) : n.rebotadoEl ? (
                  <Ayuda
                    texto={n.detalleEntrega ?? "Rebotó"}
                    lado="arriba"
                    largo
                  >
                    <span className="font-rotulo text-[11px] uppercase tracking-[0.06em] text-marca">
                      Rebotó
                    </span>
                  </Ayuda>
                ) : n.entregadoEl ? (
                  <span className="font-rotulo text-[11px] uppercase tracking-[0.06em] text-ink">
                    Entregado
                  </span>
                ) : n.programadaPara &&
                  new Date(n.programadaPara) > new Date() ? (
                  <span className="font-rotulo text-[11px] uppercase tracking-[0.06em] text-ink">
                    Sale {fechaHora(n.programadaPara)}
                  </span>
                ) : n.enviadoEl ? (
                  <span className="font-rotulo text-[11px] uppercase tracking-[0.06em] text-gray-45">
                    Enviado
                  </span>
                ) : null}
                <span className="nota text-[11.5px] text-gray-45">
                  {n.destinatario}
                </span>
                <span className="nota text-[11.5px] text-gray-45">
                  {fechaHora(n.creadoEn)}
                </span>
              </button>

              {abierto && (
                <div className="border-t border-gray-20 bg-lienzo">
                  <div className="border-b border-gray-20 px-5 py-2.5">
                    <BotonTexto onClick={() => setRevisando(n.id)}>
                      {n.entregadoEl
                        ? "Ver si llegó y qué hacer si la familia no lo ve"
                        : "¿Llegó? Ver qué pasó con este mail"}
                    </BotonTexto>
                  </div>
                  {n.errorEnvio && (
                    <div className="border-b border-gray-20 px-5 py-3 nota text-marca">
                      {frenadoPorHalley(n.errorEnvio)
                        ? n.errorEnvio
                        : `Resend rechazó el envío: ${n.errorEnvio}`}
                    </div>
                  )}
                  {/* Lo que contó el servidor del destinatario: un rebote, una
                      demora. Va aparte del error de envío porque es otra cosa:
                      ése no salió, éste salió y pasó algo después. */}
                  {n.detalleEntrega && !n.errorEnvio && (
                    <div
                      className={`border-b border-gray-20 px-5 py-3 nota ${n.rebotadoEl ? "text-marca" : ""}`}
                    >
                      {n.detalleEntrega}
                    </div>
                  )}
                  {n.remitente && (
                    <div className="border-b border-gray-20 px-5 py-2.5 nota text-[11.5px] text-gray-45">
                      Salió desde {n.remitente}
                    </div>
                  )}
                  <pre className="px-5 py-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">
                    {n.cuerpo}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <PorQueNoLlego id={revisando} alCerrar={() => setRevisando(null)} />
    </>
  );
}

/**
 * Cuánto queda del plan de Resend.
 *
 * Está acá arriba y no escondido en ajustes porque el problema que resuelve es
 * enterarse tarde: cuando el cupo se llena, Resend deja de aceptar envíos y los
 * pagos se siguen registrando, pero las familias no reciben ni el comprobante ni
 * el aviso de que les falta plata. Eso se descubre cuando alguien reclama.
 *
 * Se ve en la pantalla donde ya se miran los correos, que es donde uno está
 * cuando la pregunta aparece.
 */
function UsoDeResend() {
  const { data } = api.notificacion.uso.useQuery(undefined, {
    // El número cambia de a poco: no tiene sentido pedirlo cada tres segundos
    // como la lista de al lado.
    refetchInterval: 60_000,
  });

  const utils = api.useUtils();
  const guardar = api.notificacion.guardarPlan.useMutation({
    onSuccess: () => utils.notificacion.uso.invalidate(),
  });

  if (!data) return null;

  // Más de cien aceptados en un día es imposible en el plan gratuito: si el
  // panel dice "gratis", el que está mal es el panel.
  const planDesmentido =
    data.limiteDia !== null && data.picoDiario > data.limiteDia;

  return (
    <div className="mb-8 border border-ink">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-20 px-5 py-3">
        <span className="font-rotulo text-[12px] tracking-[0.06em] uppercase">
          Plan de envío
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {!data.enviando && (
            <span className="nota text-[11.5px] text-gray-45">
              El envío real está apagado: no se está gastando cupo.
            </span>
          )}
          <Desplegable
            compacto
            valor={data.plan}
            alCambiar={(plan) =>
              guardar.mutate({ plan: plan as typeof data.plan })
            }
            opciones={PLANES_RESEND.map((p) => ({
              valor: p.valor,
              etiqueta: p.etiqueta,
            }))}
            deshabilitado={guardar.isPending}
          />
        </div>
      </div>

      {planDesmentido && (
        <p className="nota flex items-start gap-2 border-b border-gray-20 px-5 py-3 text-[12px] text-marca">
          <IconoAlerta className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          En los últimos 30 días hubo un día con {data.picoDiario} correos
          aceptados, y el plan gratuito corta en {data.limiteDia}. La cuenta
          tiene que estar en un plan pago: elegilo arriba para que el medidor
          diga la verdad.
        </p>
      )}

      <div
        className={`grid gap-px bg-gray-20 ${data.limiteDia !== null ? "sm:grid-cols-2" : ""}`}
      >
        <Medidor rotulo="Este mes" usado={data.mes} tope={data.limiteMes} />
        {/* Los planes pagos no cortan por día: un medidor diario ahí sería
            un tope inventado. */}
        {data.limiteDia !== null && (
          <Medidor
            rotulo="Hoy"
            usado={data.dia}
            tope={data.limiteDia}
            pie="Se reinicia a las 21, que es medianoche UTC."
          />
        )}
      </div>
    </div>
  );
}

/**
 * Lo que está en cola en Resend, esperando su turno.
 *
 * Existe porque un envío en masa ya no sale de golpe: si alguien mandó a un
 * colegio a las diez y a las doce una familia dice que no le llegó nada, acá
 * se ve que le llega a las tres. Y si el envío fue un error, acá se cancela lo
 * que falta, que es lo único que se puede deshacer de un correo.
 */
function Cola() {
  const { data } = api.notificacion.cola.useQuery(undefined, {
    refetchInterval: 30_000,
  });
  const utils = api.useUtils();
  const cancelar = api.notificacion.cancelarPendientes.useMutation();
  const [confirmar, setConfirmar] = useState(false);
  const [avance, setAvance] = useState<number | null>(null);

  if (!data || (data.pendientes === 0 && avance === null)) return null;

  async function cancelarTodo() {
    setConfirmar(false);
    let total = 0;
    setAvance(0);
    // De a tandas hasta que no quede nada o Resend no deje cancelar más.
    for (;;) {
      const r = await cancelar.mutateAsync();
      total += r.canceladas;
      setAvance(total);
      if (r.quedan === 0 || r.canceladas === 0) break;
    }
    await Promise.all([
      utils.notificacion.cola.invalidate(),
      utils.notificacion.listar.invalidate(),
    ]);
    setAvance(null);
  }

  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border border-ink px-5 py-3.5">
      <div className="min-w-0">
        <div className="font-rotulo text-[12px] tracking-[0.06em] uppercase">
          En cola
        </div>
        <p className="nota mt-0.5 text-[12.5px]">
          {avance !== null
            ? `Cancelando… ${avance} hasta ahora.`
            : `${data.pendientes} correo${data.pendientes === 1 ? "" : "s"} en masa esperando su turno${
                data.hasta
                  ? `. El último sale el ${fechaHora(data.hasta)}`
                  : "."
              }`}
        </p>
      </div>
      {avance === null &&
        (confirmar ? (
          <span className="flex flex-wrap items-center gap-3">
            <span className="nota text-[12px] text-marca">
              Se cancelan todos los que faltan. No se puede deshacer.
            </span>
            <Boton onClick={() => void cancelarTodo()}>Sí, cancelar</Boton>
            <Boton variante="fantasma" onClick={() => setConfirmar(false)}>
              No
            </Boton>
          </span>
        ) : (
          <Boton variante="fantasma" onClick={() => setConfirmar(true)}>
            Cancelar los pendientes
          </Boton>
        ))}
    </div>
  );
}

/**
 * Un contador con su barra.
 *
 * La barra existe porque "412" no dice nada solo y "412 de 3.000" obliga a hacer
 * una división mental. El color aparece recién cuando importa: en el 75% avisa y
 * en el 90% alarma. Antes de eso es tinta, como todo el resto del panel — una
 * barra que siempre está pintada de algo deja de señalar.
 */
function Medidor({
  rotulo,
  usado,
  tope,
  pie,
}: {
  rotulo: string;
  usado: number;
  tope: number;
  pie?: string;
}) {
  const parte = Math.min(usado / tope, 1);
  const apretado = parte >= 0.75;
  const critico = parte >= 0.9;

  return (
    <div className="bg-paper px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-rotulo text-[11px] tracking-[0.08em] text-gray-45 uppercase">
          {rotulo}
        </span>
        <span
          className={`font-mono text-[12px] ${critico ? "text-marca" : "text-gray-45"}`}
        >
          quedan {Math.max(tope - usado, 0)}
        </span>
      </div>

      <div className="mt-1.5 font-display text-[26px] leading-none tabular-nums">
        {usado.toLocaleString("es-AR")}
        <span className="text-[15px] text-gray-45">
          {" "}
          / {tope.toLocaleString("es-AR")}
        </span>
      </div>

      {/* Fondo gris con la parte usada en tinta. Un píxel de alto mínimo para
          que el primer envío del mes se vea en vez de dar una barra vacía. */}
      <div className="mt-3 h-1.5 w-full bg-gray-20">
        <div
          className={`h-full ${critico ? "bg-marca" : "bg-ink"}`}
          style={{ width: `${Math.max(parte * 100, usado > 0 ? 1 : 0)}%` }}
        />
      </div>

      {apretado && (
        <p className={`nota mt-2 ${critico ? "text-marca" : ""}`}>
          {critico
            ? "Casi sin cupo. Si se llena, los correos dejan de salir."
            : "Se está acercando al tope."}
        </p>
      )}
      {pie && <p className="nota mt-2 text-[11px] text-gray-45">{pie}</p>}
    </div>
  );
}

/**
 * Manda una muestra de una plantilla a un email, para ver cómo llega al inbox.
 *
 * Va por Resend directo, sin guardarse en la bandeja: es una prueba, no una
 * notificación. Si Resend no está configurado, el error lo dice.
 */
function ProbarPlantillas() {
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<keyof typeof ROTULO>("RECORDATORIO");
  const [email, setEmail] = useState("");

  const enviar = api.notificacion.enviarPrueba.useMutation();

  return (
    <div className="mb-8 border border-ink">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-paper-dim"
      >
        <span className="flex items-center gap-2 font-rotulo text-[12px] uppercase tracking-[0.06em]">
          <IconoProbeta />
          Probar plantillas
        </span>
        <span className="font-rotulo text-[11px] uppercase tracking-[0.06em] text-gray-45">
          {abierto ? "Cerrar" : "Abrir"}
        </span>
      </button>

      {abierto && (
        <div className="border-t border-gray-20 p-5">
          <p className="nota mb-4 max-w-[62ch]">
            Elegí una plantilla y una casilla: te llega el mismo correo que
            recibiría una familia, con datos de ejemplo. No se guarda en la
            bandeja.
          </p>

          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Desplegable
              label="Plantilla"
              valor={tipo}
              alCambiar={(v) => setTipo(v as keyof typeof ROTULO)}
              opciones={TIPOS_MUESTRA.map(({ valor, etiqueta }) => ({
                valor,
                etiqueta,
              }))}
            />

            <Campo
              label="Mandar a"
              type="email"
              placeholder="vos@mail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Boton
              onClick={() => enviar.mutate({ tipo, email })}
              disabled={!email || enviar.isPending}
            >
              <IconoSobre />
              {enviar.isPending ? "Enviando…" : "Enviar prueba"}
            </Boton>
          </div>

          {enviar.isSuccess && (
            <p className="nota mt-4 border border-ink bg-paper-dim px-3.5 py-2.5 text-ink">
              Enviado a {email}. Revisá el inbox (y el spam, la primera vez).
            </p>
          )}
          {enviar.isError && (
            <p className="nota mt-4 border border-marca px-3.5 py-2.5 text-marca">
              {enviar.error.message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
