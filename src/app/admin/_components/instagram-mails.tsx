"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { IconoMas, IconoPapelera } from "~/app/_components/iconos";
import { BotonTexto, Etiqueta } from "~/app/_components/ui";
import { api } from "~/trpc/react";

/** Una foto más grande no hace falta para un cuadro de 170 px y pesa en el mail. */
const MAX_MB = 3;

/**
 * La sección de Instagram de los mails: en cuáles sale y qué fotos lleva.
 *
 * Vive con los textos de los mails porque es parte de lo que dicen. Todo se
 * guarda al tocarlo, como el resto de esta pantalla. Las fotos se suben igual
 * que el sonido propio de Ajustes: el navegador las manda directo a S3 con una
 * URL firmada. El botón lleva al Instagram que figura en Ajustes.
 */
export function InstagramMails() {
  const utils = api.useUtils();
  const estado = api.instagram.estado.useQuery();
  const refrescar = () => utils.instagram.estado.invalidate();
  const archivoRef = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardarCorreos = api.instagram.guardarCorreos.useMutation({
    onSuccess: refrescar,
  });
  const firmar = api.instagram.urlDeSubida.useMutation();
  const agregar = api.instagram.agregar.useMutation();
  const quitar = api.instagram.quitar.useMutation({ onSuccess: refrescar });

  async function subir(archivo: File) {
    setError(null);
    const tipo = archivo.type;
    if (tipo !== "image/jpeg" && tipo !== "image/png") {
      setError("Subí una foto JPG o PNG. Las de iPhone (HEIC) no se ven en todos los mails.");
      return;
    }
    if (archivo.size > MAX_MB * 1024 * 1024) {
      setError(`Tiene que pesar menos de ${MAX_MB} MB: en el mail se ve chica.`);
      return;
    }
    setSubiendo(true);
    try {
      const { url, id } = await firmar.mutateAsync({ contentType: tipo });
      const r = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": tipo },
        body: archivo,
      });
      if (!r.ok) throw new Error(`S3 respondió ${r.status}`);
      await agregar.mutateAsync({ id });
      await refrescar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir la foto.");
    } finally {
      setSubiendo(false);
    }
  }

  if (!estado.data) {
    return estado.isError ? (
      <p className="nota mt-10 text-marca">
        No se pudo cargar la sección de Instagram: {estado.error.message}
      </p>
    ) : null;
  }
  const e = estado.data;
  const lleno = e.fotos.length >= e.maxFotos;

  const cambiarCorreo = (id: (typeof e.correos)[number], puesto: boolean) =>
    guardarCorreos.mutate({
      correos: puesto ? [...e.correos, id] : e.correos.filter((c) => c !== id),
    });

  return (
    <section className="mt-10 border border-ink bg-paper p-6 sm:p-7">
      <h3 className="font-rotulo text-[13px] tracking-[0.08em] uppercase">
        Instagram en los mails
      </h3>
      <p className="nota mt-1 max-w-[66ch]">
        Una sección al pie de los mails elegidos, para que las familias sigan a
        Halley: unas fotos y un botón al Instagram.
      </p>

      {/* En qué mails */}
      <div className="mt-6">
        <Etiqueta>En qué mails sale</Etiqueta>
        <div className="mt-2 grid gap-2">
          {e.opcionesCorreos.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={e.correos.includes(c.id)}
                disabled={guardarCorreos.isPending}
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

      {/* Las fotos */}
      <div className="mt-8 border-t border-gray-20 pt-6">
        <Etiqueta>Las fotos</Etiqueta>
        <p className="nota mt-1.5 max-w-[66ch]">
          Hasta {e.maxFotos}, en una fila. Se ven en cuadrado: si no lo son, se
          recortan desde arriba. Sin fotos, la sección sale igual con el botón.
        </p>

        <div className="mt-4 grid max-w-[560px] grid-cols-3 gap-3">
          {e.fotos.map((f, i) => (
            <div key={f.id}>
              <div className="aspect-square overflow-hidden border border-ink bg-paper-dim">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={f.imagen}
                  alt={`Foto ${i + 1} de la sección`}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <BotonTexto
                className="mt-1.5 text-[11px] text-gray-45"
                disabled={quitar.isPending}
                onClick={() => quitar.mutate({ id: f.id })}
              >
                <IconoPapelera />
                Quitar
              </BotonTexto>
            </div>
          ))}
          {!lleno && (
            <button
              type="button"
              disabled={subiendo || !e.s3}
              onClick={() => archivoRef.current?.click()}
              className="flex aspect-square flex-col items-center justify-center gap-2 border border-dashed border-gray-45 text-gray-45 hover:border-ink hover:text-ink disabled:opacity-50"
            >
              <IconoMas />
              <span className="font-rotulo text-[11px] tracking-[0.06em] uppercase">
                {subiendo ? "Subiendo…" : "Subir foto"}
              </span>
            </button>
          )}
        </div>
        <input
          ref={archivoRef}
          type="file"
          accept="image/jpeg,image/png"
          className="hidden"
          onChange={(ev) => {
            const f = ev.target.files?.[0];
            if (f) void subir(f);
            ev.target.value = "";
          }}
        />
        <p className="nota mt-2 text-[11.5px]">
          JPG o PNG de hasta {MAX_MB} MB. Quitar una foto la saca de los mails
          nuevos; los que ya salieron la siguen mostrando.
        </p>
        {!e.s3 && (
          <p className="nota mt-2 text-marca">
            Falta configurar S3 para poder subir fotos.
          </p>
        )}
        {error && <p className="nota mt-2 text-[12px] text-marca">{error}</p>}
      </div>

      {/* El botón */}
      <div className="mt-8 border-t border-gray-20 pt-6">
        <Etiqueta>El botón</Etiqueta>
        <p className="nota mt-1.5 max-w-[66ch]">
          {e.perfil ? (
            <>
              Dice &ldquo;Seguir a @{e.usuario}&rdquo; y lleva a{" "}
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
      </div>

      <p className="nota mt-6 text-[11.5px]">
        Para ver cómo llega, mandate una muestra de Plan terminado desde la
        Bandeja.
      </p>
    </section>
  );
}
