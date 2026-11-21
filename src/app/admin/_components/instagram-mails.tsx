"use client";

import Link from "next/link";
import { useState } from "react";

import { IconoAlerta } from "~/app/_components/iconos";
import { Desplegable } from "~/app/_components/desplegable";
import { Boton, BotonTexto, Campo, Etiqueta } from "~/app/_components/ui";
import { fecha, fechaHora } from "~/lib/format";
import { api } from "~/trpc/react";

/**
 * La sección de Instagram de los mails: en cuáles sale, cuántos posts y cuáles.
 *
 * Vive con los textos de los mails porque es parte de lo que dicen. Todo se
 * guarda al tocarlo, como el resto de esta pantalla. Los posts llegan solos
 * de Instagram una vez conectada la cuenta; acá sólo se eligen los que no
 * tienen que salir. Sin conectar, la sección sale igual con el botón para
 * seguir la cuenta, que es lo que más importa.
 */
export function InstagramMails() {
  const utils = api.useUtils();
  const estado = api.instagram.estado.useQuery();
  const refrescar = () => utils.instagram.estado.invalidate();

  const [token, setToken] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const guardar = api.instagram.guardar.useMutation({ onSuccess: refrescar });
  const ocultar = api.instagram.ocultar.useMutation({ onSuccess: refrescar });
  const conectar = api.instagram.conectar.useMutation({
    onSuccess: async (r) => {
      setToken("");
      setAviso(
        r.ok
          ? "Conectada. Ya están los últimos posts."
          : `Se conectó, pero no se pudieron traer los posts: ${r.error}`,
      );
      await refrescar();
    },
  });
  const actualizar = api.instagram.actualizar.useMutation({
    onSuccess: async (r) => {
      setAviso(r.ok ? "Posts actualizados." : (r.error ?? null));
      await refrescar();
    },
  });
  const desconectar = api.instagram.desconectar.useMutation({
    onSuccess: async () => {
      setConfirmando(false);
      setAviso("Desconectada. La sección sigue saliendo, sólo con el botón.");
      await refrescar();
    },
  });

  if (!estado.data) {
    return estado.isError ? (
      <p className="nota mt-10 text-marca">
        No se pudo cargar la sección de Instagram: {estado.error.message}
      </p>
    ) : null;
  }
  const e = estado.data;

  const cambiarCorreo = (id: (typeof e.correos)[number], puesto: boolean) =>
    guardar.mutate({
      cantidad: e.cantidad,
      correos: puesto
        ? [...e.correos, id]
        : e.correos.filter((c) => c !== id),
    });

  return (
    <section className="mt-10 border border-ink bg-paper p-6 sm:p-7">
      <h3 className="font-rotulo text-[13px] tracking-[0.08em] uppercase">
        Instagram en los mails
      </h3>
      <p className="nota mt-1 max-w-[66ch]">
        Una sección al pie de los mails elegidos, para que las familias sigan a
        Halley: los últimos posts de la cuenta y un botón para seguirla.
      </p>

      {/* En qué mails y cuántos posts */}
      <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_200px]">
        <div>
          <Etiqueta>En qué mails sale</Etiqueta>
          <div className="mt-2 grid gap-2">
            {e.opcionesCorreos.map((c) => (
              <label
                key={c.id}
                className="flex cursor-pointer items-center gap-2.5"
              >
                <input
                  type="checkbox"
                  checked={e.correos.includes(c.id)}
                  disabled={guardar.isPending}
                  onChange={(ev) => cambiarCorreo(c.id, ev.target.checked)}
                  className="h-4 w-4 accent-[var(--color-ink)]"
                />
                <span className="text-[13.5px]">{c.etiqueta}</span>
              </label>
            ))}
          </div>
          {e.correos.length === 0 && (
            <p className="nota mt-2 text-[11.5px]">
              Con ninguno marcado, la sección no sale en ningún mail.
            </p>
          )}
        </div>
        <Desplegable
          label="Cuántos posts"
          valor={String(e.cantidad)}
          deshabilitado={guardar.isPending}
          alCambiar={(v) =>
            guardar.mutate({
              cantidad: v === "6" ? 6 : 3,
              correos: e.correos,
            })
          }
          opciones={[
            { valor: "3", etiqueta: "3, una fila" },
            { valor: "6", etiqueta: "6, dos filas" },
          ]}
        />
      </div>

      {/* La cuenta */}
      <div className="mt-8 border-t border-gray-20 pt-6">
        <Etiqueta>La cuenta</Etiqueta>
        <p className="nota mt-1.5 max-w-[66ch]">
          {e.perfil ? (
            <>
              El botón lleva a{" "}
              <a
                href={e.perfil}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                {e.perfil.replace(/^https?:\/\/(www\.)?/, "")}
              </a>
              . Se cambia en{" "}
              <Link href="/admin/ajustes" className="underline underline-offset-2">
                Ajustes
              </Link>
              .
            </>
          ) : (
            <>
              Falta el link de Instagram en{" "}
              <Link href="/admin/ajustes" className="underline underline-offset-2">
                Ajustes
              </Link>
              : sin él, la sección no sale.
            </>
          )}
        </p>

        {e.conectado ? (
          <div className="mt-4">
            <p className="text-[13.5px]">
              Conectada como <strong className="font-normal">@{e.usuario}</strong>.
            </p>
            <p className="nota mt-1 text-[11.5px]">
              {e.tokenVence
                ? `La conexión vence el ${fecha(e.tokenVence)} y se renueva sola cada semana, mientras salgan mails o se actualice desde acá. `
                : ""}
              {/* La fecha va al final sin punto propio: la hora ya termina en
                  "p. m." y con otro punto quedaba doble. */}
              {e.sincronizadoEl
                ? `Última vez que se trajeron los posts: ${fechaHora(e.sincronizadoEl)}`
                : "Todavía no se trajeron posts."}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <Boton
                variante="fantasma"
                disabled={actualizar.isPending}
                onClick={() => {
                  setAviso(null);
                  actualizar.mutate();
                }}
              >
                {actualizar.isPending ? "Trayendo posts…" : "Actualizar ahora"}
              </Boton>
              <BotonTexto
                className="text-gray-45"
                disabled={desconectar.isPending}
                onClick={() =>
                  confirmando ? desconectar.mutate() : setConfirmando(true)
                }
              >
                {confirmando
                  ? "¿Seguro? Dejan de salir los posts"
                  : "Desconectar"}
              </BotonTexto>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <p className="nota max-w-[66ch]">
              Sin conectar, la sección sale igual, sólo con el botón para
              seguir la cuenta. Para que salgan los posts:
            </p>
            <ol className="nota mt-2 grid max-w-[66ch] list-decimal gap-1 pl-5 text-[12.5px]">
              <li>
                La cuenta de Instagram de Halley tiene que ser profesional (de
                empresa o de creador).
              </li>
              <li>
                En developers.facebook.com, crear una app de tipo Empresa y
                agregarle Instagram.
              </li>
              <li>
                En Instagram, en la configuración de la API con inicio de sesión
                de Instagram, tocar Generar token al lado de la cuenta y entrar
                con ella.
              </li>
              <li>Copiar el token y pegarlo acá abajo.</li>
            </ol>
            <form
              className="mt-4 flex max-w-[560px] flex-wrap items-end gap-3"
              onSubmit={(ev) => {
                ev.preventDefault();
                setAviso(null);
                conectar.mutate({ token });
              }}
            >
              <Campo
                label="Token de Instagram"
                type="password"
                autoComplete="off"
                value={token}
                onChange={(ev) => setToken(ev.target.value)}
                placeholder="IGAA…"
                className="min-w-[240px] flex-1"
              />
              <Boton type="submit" disabled={conectar.isPending || token.trim().length < 20}>
                {conectar.isPending ? "Conectando…" : "Conectar"}
              </Boton>
            </form>
            {conectar.isError && (
              <p className="nota mt-2 text-marca">{conectar.error.message}</p>
            )}
          </div>
        )}

        {e.error && (
          <p className="mt-4 flex max-w-[66ch] items-start gap-2 border border-marca px-3 py-2 text-[12.5px] text-marca">
            <IconoAlerta className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              La última actualización falló: {e.error} Los mails siguen saliendo
              con los posts de antes.
            </span>
          </p>
        )}
        {aviso && <p className="nota mt-3 text-[12px]">{aviso}</p>}
      </div>

      {/* Los posts */}
      {e.posts.length > 0 && (
        <div className="mt-8 border-t border-gray-20 pt-6">
          <Etiqueta>Los posts</Etiqueta>
          <p className="nota mt-1.5 max-w-[66ch]">
            Salen los primeros {e.cantidad} que no estén ocultos. Ocultá los que
            no van con un mail a las familias.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {e.posts.map((p) => (
              <div key={p.id}>
                <a
                  href={p.enlace}
                  target="_blank"
                  rel="noreferrer"
                  title={p.texto || "Ver en Instagram"}
                  className={`relative block aspect-square overflow-hidden border ${
                    p.enElMail ? "border-ink" : "border-gray-20"
                  } bg-paper-dim`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.imagen}
                    alt={p.texto || "Post de Instagram"}
                    className={`h-full w-full object-cover ${p.oculto ? "opacity-30" : ""}`}
                  />
                  {(p.enElMail || p.oculto) && (
                    <span
                      className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 font-rotulo text-[9.5px] tracking-[0.08em] uppercase ${
                        p.enElMail ? "bg-ink text-paper" : "bg-paper text-gray-45"
                      }`}
                    >
                      {p.enElMail ? "En el mail" : "Oculto"}
                    </span>
                  )}
                </a>
                <BotonTexto
                  className="mt-1.5 text-[11px] text-gray-45"
                  disabled={ocultar.isPending}
                  onClick={() => ocultar.mutate({ id: p.id, oculto: !p.oculto })}
                >
                  {p.oculto ? "Mostrar" : "Ocultar"}
                </BotonTexto>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="nota mt-6 text-[11.5px]">
        Para ver cómo llega, mandate una muestra de Plan terminado desde la
        Bandeja.
      </p>
    </section>
  );
}
