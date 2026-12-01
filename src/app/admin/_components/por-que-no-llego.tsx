"use client";

import Link from "next/link";
import { useState } from "react";

import { ESTADO_RESEND, ROTULO_NOTIFICACION } from "~/app/_datos/correo";
import { IconoAlerta, IconoReloj, IconoTilde } from "~/app/_components/iconos";
import { Modal } from "~/app/_components/modal";
import { BotonTexto, Etiqueta } from "~/app/_components/ui";
import { fechaHora } from "~/lib/format";
import { api } from "~/trpc/react";

/**
 * Qué pasó con un mail: si llegó, por qué no, y qué hacer.
 *
 * Es la respuesta a "a la familia de Fulano no le llegó". Arriba va la
 * respuesta en una frase y lo que hay que hacer; abajo, los datos y el
 * detalle técnico para quien quiera mirarlo, que casi nunca es quien pregunta.
 *
 * Cada vez que se abre le pregunta a Resend: sin los avisos de entrega
 * conectados es la única forma de saber si un mail rebotó.
 */
export function PorQueNoLlego({
  id,
  alCerrar,
}: {
  /** `null` cierra el modal. */
  id: string | null;
  alCerrar: () => void;
}) {
  const utils = api.useUtils();
  const consulta = api.notificacion.diagnostico.useQuery(
    { id: id ?? "" },
    { enabled: !!id, staleTime: 0, refetchOnWindowFocus: false },
  );
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const desbloquear = api.correo.desbloquear.useMutation({
    onSuccess: async () => {
      setConfirmando(false);
      setAviso("Desbloqueada. Los próximos mails le vuelven a salir.");
      await utils.notificacion.diagnostico.invalidate();
    },
    onError: (e) => setAviso(e.message),
  });

  const cerrar = () => {
    setConfirmando(false);
    setAviso(null);
    alCerrar();
  };

  const d = consulta.data;
  const r = d?.razon;

  const sello =
    r?.llego === true
      ? { texto: "Llegó", clase: "border-ink text-ink", icono: <IconoTilde /> }
      : r?.llego === false
        ? { texto: "No llegó", clase: "border-marca text-marca", icono: <IconoAlerta /> }
        : { texto: "Todavía no se sabe", clase: "border-gray-45 text-gray-45", icono: <IconoReloj /> };

  return (
    <Modal
      abierto={!!id}
      alCerrar={cerrar}
      eyebrow="Qué pasó con este mail"
      titulo={r?.titulo ?? (consulta.isError ? "No se pudo revisar" : "Revisando…")}
    >
      {consulta.isPending && id ? (
        <p className="nota">Preguntándole a Resend…</p>
      ) : consulta.isError ? (
        <p className="nota text-marca">{consulta.error.message}</p>
      ) : d && r ? (
        <div className="grid gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-rotulo text-[11.5px] tracking-[0.06em] uppercase ${sello.clase}`}
            >
              {sello.icono}
              {sello.texto}
            </span>
            {r.llego === true && r.tono === "bien" && (
              <span className="nota text-[11.5px]">
                al servidor de la familia, no necesariamente a su bandeja de entrada
              </span>
            )}
          </div>

          <p className="text-[14px] leading-relaxed">{r.explicacion}</p>

          {r.queHacer.length > 0 && (
            <div>
              <Etiqueta>Qué hacer</Etiqueta>
              <ol className="mt-2 grid list-decimal gap-1.5 pl-5 text-[13.5px]">
                {r.queHacer.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ol>
            </div>
          )}

          {d.bloqueo && (
            <div className="border border-marca px-3.5 py-3">
              <p className="nota text-marca">
                {d.bloqueo.email} está bloqueada desde el {d.bloqueo.desde}{" "}
                {d.bloqueo.motivo === "queja"
                  ? "porque marcó un mail como spam."
                  : "porque rebotó."}
              </p>
              <BotonTexto
                className="mt-2"
                disabled={desbloquear.isPending}
                onClick={() =>
                  confirmando
                    ? desbloquear.mutate({ email: d.bloqueo!.email })
                    : setConfirmando(true)
                }
              >
                {confirmando
                  ? "¿Seguro? Si la dirección sigue mal, va a volver a rebotar"
                  : "Desbloquear"}
              </BotonTexto>
            </div>
          )}
          {aviso && <p className="nota text-[12px]">{aviso}</p>}

          <div className="border border-gray-20">
            <Fila rotulo="Mail" valor={`${ROTULO_NOTIFICACION[d.tipo]}: ${d.asunto}`} />
            <Fila rotulo="Para" valor={d.destinatario} mono />
            {d.remitente && <Fila rotulo="Desde" valor={d.remitente} mono />}
            <Fila rotulo="Se armó" valor={fechaHora(d.creadoEn)} />
            {d.enviadoEl && <Fila rotulo="Salió" valor={fechaHora(d.enviadoEl)} />}
            {!d.enviadoEl && d.programadaPara && (
              <Fila rotulo="Sale" valor={fechaHora(d.programadaPara)} />
            )}
            <Fila
              rotulo="Según Resend"
              valor={
                d.resend.consultado && d.resend.estado
                  ? (ESTADO_RESEND[d.resend.estado] ?? d.resend.estado)
                  : d.resend.fallo
                    ? `No se pudo consultar: ${d.resend.fallo}`
                    : "Sin consultar: este mail no pasó por Resend"
              }
            />
          </div>

          {d.detalleTecnico && (
            <details className="nota text-[11.5px]">
              <summary className="cursor-pointer">
                Lo que contestó el servidor de la familia
              </summary>
              <p className="mt-2 font-mono text-[11px] break-words">
                {d.detalleTecnico}
              </p>
            </details>
          )}

          {d.alumno && (
            <p className="nota text-[12px]">
              Alumno:{" "}
              <Link
                href={`/admin/grupos/${d.alumno.grupoId}`}
                className="underline underline-offset-2"
              >
                {d.alumno.nombre}
              </Link>{" "}
              (se abre su curso; la ficha está en Acciones).
            </p>
          )}
        </div>
      ) : null}
    </Modal>
  );
}

function Fila({
  rotulo,
  valor,
  mono = false,
}: {
  rotulo: string;
  valor: string;
  mono?: boolean;
}) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-3 border-b border-gray-20 px-3.5 py-2 last:border-b-0">
      <span className="font-rotulo text-[10.5px] tracking-[0.06em] text-gray-45 uppercase">
        {rotulo}
      </span>
      <span className={`text-[12.5px] break-words ${mono ? "font-mono text-[11.5px]" : ""}`}>
        {valor}
      </span>
    </div>
  );
}
