"use client";

import { useCallback, useDeferredValue, useMemo, useState } from "react";

import { IconoSobre } from "~/app/_components/iconos";
import { Modal } from "~/app/_components/modal";
import {
  Boton,
  BotonTexto,
  Campo,
  CampoTexto,
  Etiqueta,
} from "~/app/_components/ui";
import { fechaHora } from "~/lib/format";
import {
  POSICIONES_IMAGEN,
  VARIABLES_MENSAJE,
  armarMensaje,
  esFlyerSolo,
  urlImagenMensaje,
  usaAlumno,
  type ContenidoMensaje,
  type PosicionImagen,
} from "~/lib/mensaje";
import { api, type RouterOutputs } from "~/trpc/react";

type Colegio = RouterOutputs["mensaje"]["colegios"][number];

/** Las mismas que el envío en masa: el avance se ve tanda por tanda. */
const TANDA = 25;

const VACIO: ContenidoMensaje = {
  asunto: "",
  titulo: "",
  mensaje: "",
  boton: false,
  imagen: null,
};

/** Un flyer pesa: más que esto ya tarda en cargar en un celular con datos. */
const MAX_MB_IMAGEN = 5;

/**
 * Escribirle a un colegio desde la Bandeja.
 *
 * Un botón por colegio. Adentro se eligen los cursos de ese colegio y, si un
 * curso tiene carpetas, cuáles; se escribe el mensaje y la vista previa es el
 * mail tal cual le llega a una familia, armado con la misma función que lo
 * manda. Sale con el ritmo de los envíos en masa, nunca de golpe.
 */
export function MensajesAColegios() {
  const colegios = api.mensaje.colegios.useQuery();
  const [abierto, setAbierto] = useState<Colegio | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  if (!colegios.data?.length) return null;

  return (
    <div className="mb-8 border border-ink p-5">
      <div className="flex items-center gap-2 font-rotulo text-[12px] tracking-[0.06em] uppercase">
        <IconoSobre />
        Escribirle a un colegio
      </div>
      <p className="nota mt-1.5 max-w-[66ch]">
        Un mensaje propio, con el formato de los mails de Halley, para todos los
        cursos de un colegio o sólo algunos. Sale de a poco, con el ritmo de los
        envíos en masa.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {colegios.data.map((c) => {
          const alumnos = c.cursos.reduce((t, x) => t + x.alumnos, 0);
          return (
            <button
              key={c.clave}
              type="button"
              onClick={() => {
                setAviso(null);
                setAbierto(c);
              }}
              className="border border-gray-20 px-3 py-2 text-left hover:border-ink"
            >
              <span className="block text-[13px]">{c.nombre}</span>
              <span className="block font-rotulo text-[10px] tracking-[0.06em] text-gray-45 uppercase">
                {c.cursos.length} {c.cursos.length === 1 ? "curso" : "cursos"} · {alumnos} alumnos
              </span>
            </button>
          );
        })}
      </div>
      {aviso && <p className="nota mt-3 text-[12px] text-ink">{aviso}</p>}

      <RedactarMensaje
        colegio={abierto}
        alCerrar={() => setAbierto(null)}
        alTerminar={(texto) => {
          setAbierto(null);
          setAviso(texto);
        }}
      />
    </div>
  );
}

/** Qué se eligió de cada curso: `null` es el curso entero. */
type Eleccion = Record<string, string[] | null>;

function RedactarMensaje({
  colegio,
  alCerrar,
  alTerminar,
}: {
  colegio: Colegio | null;
  alCerrar: () => void;
  alTerminar: (aviso: string) => void;
}) {
  const utils = api.useUtils();
  const [eleccion, setEleccion] = useState<Eleccion>({});
  const [contenido, setContenido] = useState<ContenidoMensaje>(VACIO);
  const [subiendo, setSubiendo] = useState(false);
  const [errorImagen, setErrorImagen] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [avance, setAvance] = useState<{
    hechos: number;
    total: number;
    enviados: number;
    fallados: { alumno: string; motivo: string }[];
  } | null>(null);

  // Al abrir otro colegio se arranca con todos sus cursos elegidos y el
  // mensaje en blanco. Ajustar estado en el render, como pide React, para no
  // pintar primero lo del colegio anterior.
  const [deQuien, setDeQuien] = useState<string | null>(null);
  if (colegio && colegio.clave !== deQuien) {
    setDeQuien(colegio.clave);
    setEleccion(Object.fromEntries(colegio.cursos.map((c) => [c.id, null])));
    setContenido(VACIO);
    setErrorImagen(null);
    setConfirmando(false);
    setAvance(null);
  }

  const lista = useMemo(
    () =>
      Object.entries(eleccion).map(([grupoId, carpetas]) => ({
        grupoId,
        carpetas,
      })),
    [eleccion],
  );
  const alcance = api.mensaje.destinatarios.useQuery(
    { eleccion: lista },
    { enabled: !!colegio && lista.length > 0 },
  );

  // Dos hermanos con la misma casilla reciben uno solo, salvo que el mensaje
  // los nombre: ahí cada uno tiene el suyo.
  const porAlumno = usaAlumno(contenido);
  const pares = useMemo(() => {
    const todos = alcance.data?.pares ?? [];
    if (porAlumno) return todos;
    const vistos = new Set<string>();
    return todos.filter((p) => !vistos.has(p.email) && vistos.add(p.email));
  }, [alcance.data, porAlumno]);

  const estimado = api.envio.estimar.useQuery(
    { cantidad: Math.max(1, Math.min(5000, pares.length)) },
    { enabled: !!colegio && pares.length > 0 && !avance },
  );

  // La vista previa se arma en el navegador con la misma función que manda.
  // El valor diferido deja escribir sin trabas aunque el mail sea largo.
  const diferido = useDeferredValue(contenido);
  const muestra = alcance.data?.muestra ?? { alumno: "Lucía Bustos", curso: "6TO A" };
  const vista = useMemo(
    () =>
      armarMensaje(
        {
          ...diferido,
          asunto: diferido.asunto || "El asunto del mail",
          mensaje:
            diferido.mensaje ||
            (esFlyerSolo(diferido) ? "" : "Acá va lo que escribas."),
        },
        muestra,
        "#",
      ),
    [diferido, muestra],
  );

  const tanda = api.mensaje.tanda.useMutation();
  const firmarImagen = api.mensaje.urlDeSubidaImagen.useMutation();
  const confirmarImagen = api.mensaje.confirmarImagen.useMutation();
  const mandando = avance !== null && avance.hechos < avance.total;
  const flyerSolo = esFlyerSolo(contenido);
  const listo =
    !!contenido.asunto.trim() && (flyerSolo || !!contenido.mensaje.trim());

  /** Subir la imagen: firmar, PUT directo a S3 y confirmar que llegó. */
  async function subirImagen(archivo: File) {
    setErrorImagen(null);
    const tipo = archivo.type;
    if (tipo !== "image/jpeg" && tipo !== "image/png" && tipo !== "image/gif") {
      setErrorImagen("Subí un JPG, PNG o GIF. Otros formatos no se ven en todos los mails.");
      return;
    }
    if (archivo.size > MAX_MB_IMAGEN * 1024 * 1024) {
      setErrorImagen(`Tiene que pesar menos de ${MAX_MB_IMAGEN} MB.`);
      return;
    }
    setSubiendo(true);
    try {
      const { url, id } = await firmarImagen.mutateAsync({ contentType: tipo });
      const r = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": tipo },
        body: archivo,
      });
      if (!r.ok) throw new Error(`S3 respondió ${r.status}`);
      await confirmarImagen.mutateAsync({ id });
      setConfirmando(false);
      setContenido((c) => ({
        ...c,
        imagen: { id, posicion: c.imagen?.posicion ?? "banner", enlace: c.imagen?.enlace ?? "" },
      }));
    } catch (e) {
      setErrorImagen(e instanceof Error ? e.message : "No se pudo subir la imagen.");
    } finally {
      setSubiendo(false);
    }
  }

  const cambiarImagen = (cambios: Partial<{ posicion: PosicionImagen; enlace: string }>) => {
    setConfirmando(false);
    setContenido((c) => (c.imagen ? { ...c, imagen: { ...c.imagen, ...cambios } } : c));
  };

  async function mandar() {
    const estado = { hechos: 0, total: pares.length, enviados: 0, fallados: [] as { alumno: string; motivo: string }[] };
    setAvance({ ...estado });
    for (let i = 0; i < pares.length; i += TANDA) {
      const lote = pares.slice(i, i + TANDA);
      try {
        const r = await tanda.mutateAsync({ pares: lote, contenido });
        estado.enviados += r.enviados;
        estado.fallados.push(...r.fallados);
      } catch (e) {
        estado.fallados.push({
          alumno: `tanda de ${lote.length}`,
          motivo: e instanceof Error ? e.message : "no se pudo",
        });
      }
      estado.hechos += lote.length;
      setAvance({ ...estado });
    }
    const cola = await utils.notificacion.cola.fetch();
    await utils.notificacion.listar.invalidate();
    alTerminar(
      `${colegio?.nombre}: ${estado.enviados} ${estado.enviados === 1 ? "mail" : "mails"} en cola` +
        (cola.hasta ? `, el último sale ${fechaHora(cola.hasta)}` : "") +
        (estado.fallados.length ? ` · ${estado.fallados.length} sin salir` : ""),
    );
  }

  const cambiar = (campo: keyof ContenidoMensaje, valor: string | boolean) => {
    setConfirmando(false);
    setContenido((c) => ({ ...c, [campo]: valor }));
  };

  const alternarCurso = (id: string) => {
    setConfirmando(false);
    setEleccion((e) => {
      const n = { ...e };
      if (id in n) delete n[id];
      else n[id] = null;
      return n;
    });
  };
  const alternarCarpeta = (curso: Colegio["cursos"][number], carpeta: string) => {
    setConfirmando(false);
    setEleccion((e) => {
      const todas = curso.carpetas.map((c) => c.id);
      const actuales = e[curso.id] === null ? todas : (e[curso.id] ?? []);
      const nuevas = actuales.includes(carpeta)
        ? actuales.filter((c) => c !== carpeta)
        : [...actuales, carpeta];
      const n = { ...e };
      if (nuevas.length === 0) delete n[curso.id];
      else n[curso.id] = nuevas.length === todas.length ? null : nuevas;
      return n;
    });
  };
  const todosElegidos =
    !!colegio && colegio.cursos.every((c) => eleccion[c.id] === null);

  const descartes = Object.entries(alcance.data?.descartes ?? {});
  const familias = alcance.data?.familias ?? 0;

  return (
    <Modal
      abierto={!!colegio}
      alCerrar={mandando ? () => undefined : alCerrar}
      eyebrow="Escribirle a un colegio"
      titulo={colegio?.nombre ?? ""}
      ancho="w-[min(1260px,calc(100vw-2rem))]"
    >
      {colegio && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_660px]">
          {/* ------------------------------------------------ a quién y qué */}
          <div className="grid content-start gap-6">
            <div>
              <Etiqueta>Enviar a</Etiqueta>
              <label className="mt-2 flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={todosElegidos}
                  disabled={mandando}
                  onChange={() => {
                    setConfirmando(false);
                    setEleccion(
                      todosElegidos
                        ? {}
                        : Object.fromEntries(colegio.cursos.map((c) => [c.id, null])),
                    );
                  }}
                  className="h-4 w-4 accent-[var(--color-ink)]"
                />
                <span className="font-rotulo text-[11.5px] tracking-[0.06em] uppercase">
                  Todos los cursos
                </span>
              </label>
              <div className="mt-2 grid gap-1.5 border-l border-gray-20 pl-4">
                {colegio.cursos.map((curso) => {
                  const elegido = curso.id in eleccion;
                  const carpetas = eleccion[curso.id];
                  return (
                    <div key={curso.id}>
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={elegido}
                          disabled={mandando}
                          onChange={() => alternarCurso(curso.id)}
                          className="h-4 w-4 accent-[var(--color-ink)]"
                        />
                        <span className="text-[13.5px]">{curso.nombre}</span>
                        <span className="nota text-[11.5px]">
                          {curso.alumnos} alumnos{curso.prueba ? " · de prueba" : ""}
                        </span>
                      </label>
                      {elegido && curso.carpetas.length > 0 && (
                        <div className="mt-1 ml-6 flex flex-wrap gap-x-4 gap-y-1">
                          {curso.carpetas.map((c) => (
                            <label key={c.id} className="flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={carpetas === null || !!carpetas?.includes(c.id)}
                                disabled={mandando}
                                onChange={() => alternarCarpeta(curso, c.id)}
                                className="h-3.5 w-3.5 accent-[var(--color-ink)]"
                              />
                              <span className="text-[12.5px]">
                                {c.nombre}{" "}
                                <span className="text-gray-45">({c.alumnos})</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4">
              <Etiqueta>El mensaje</Etiqueta>
              <Campo
                label="Asunto"
                value={contenido.asunto}
                maxLength={150}
                disabled={mandando}
                onChange={(e) => cambiar("asunto", e.target.value)}
                placeholder="Fecha de la entrega de fotos"
              />
              {/* La imagen: un banner arriba, un flyer en la plantilla, o el
                  flyer solo. Va antes del texto porque decide si hace falta. */}
              <div>
                <Etiqueta>Imagen (opcional)</Etiqueta>
                {contenido.imagen ? (
                  <div className="mt-2 grid gap-3 sm:grid-cols-[140px_1fr]">
                    <div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={urlImagenMensaje(contenido.imagen.id)}
                        alt="La imagen del mensaje"
                        className="w-full border border-gray-20"
                      />
                      <BotonTexto
                        className="mt-1.5 text-[11px] text-gray-45"
                        disabled={mandando}
                        onClick={() => {
                          setConfirmando(false);
                          setContenido((c) => ({ ...c, imagen: null }));
                        }}
                      >
                        Quitar
                      </BotonTexto>
                    </div>
                    <div className="grid content-start gap-2">
                      {POSICIONES_IMAGEN.map((p) => (
                        <label key={p.valor} className="flex cursor-pointer items-center gap-2.5">
                          <input
                            type="radio"
                            name="posicion-imagen"
                            checked={contenido.imagen?.posicion === p.valor}
                            disabled={mandando}
                            onChange={() => cambiarImagen({ posicion: p.valor })}
                            className="h-4 w-4 accent-[var(--color-ink)]"
                          />
                          <span className="text-[13px]">{p.etiqueta}</span>
                        </label>
                      ))}
                      <Campo
                        label="Al tocarla lleva a (opcional)"
                        type="url"
                        value={contenido.imagen.enlace}
                        maxLength={500}
                        disabled={mandando}
                        onChange={(e) => cambiarImagen({ enlace: e.target.value })}
                        placeholder="https://instagram.com/halley_audiovisual"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 border border-dashed border-gray-45 px-3 py-2 font-rotulo text-[11px] tracking-[0.06em] text-gray-45 uppercase hover:border-ink hover:text-ink">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/gif"
                        className="hidden"
                        disabled={subiendo || mandando}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void subirImagen(f);
                          e.target.value = "";
                        }}
                      />
                      {subiendo ? "Subiendo…" : "Subir un banner o un flyer"}
                    </label>
                    <p className="nota mt-1.5 text-[11.5px]">
                      JPG, PNG o GIF de hasta {MAX_MB_IMAGEN} MB. Un banner se ve mejor
                      a 1200 px de ancho; un flyer, a 1200 de ancho por lo que
                      haga falta de alto.
                    </p>
                  </div>
                )}
                {errorImagen && (
                  <p className="nota mt-1.5 text-[12px] text-marca">{errorImagen}</p>
                )}
                {flyerSolo && (
                  <p className="nota mt-2 border border-marca px-3 py-2 text-[12px] text-marca">
                    Un mail que es sólo una imagen es el que más va a parar a spam
                    o a Promociones: los filtros no pueden leerlo. Si podés,
                    usá «En la plantilla, debajo del texto» y escribí un par de
                    líneas.
                  </p>
                )}
              </div>
              {!flyerSolo && (
                <Campo
                  label="Título (opcional)"
                  value={contenido.titulo}
                  maxLength={150}
                  disabled={mandando}
                  onChange={(e) => cambiar("titulo", e.target.value)}
                  placeholder="Si lo dejás vacío, va el asunto"
                />
              )}
              <CampoTexto
                label={flyerSolo ? "Texto (opcional)" : "Mensaje"}
                rows={flyerSolo ? 4 : 9}
                value={contenido.mensaje}
                maxLength={5000}
                disabled={mandando}
                onChange={(e) => cambiar("mensaje", e.target.value)}
                placeholder={"Hola familias de {curso}:\n\nLes contamos que…"}
                hint={
                  flyerSolo
                    ? "Con el flyer solo, el texto no se ve en el mail: va en la versión en texto, la que leen los filtros y algunos celulares."
                    : `Una línea en blanco separa los párrafos. ${VARIABLES_MENSAJE.map((v) => `{${v.clave}} se cambia por el ${v.ayuda}`).join(" y ")} de cada familia.`
                }
              />
              {!flyerSolo && (
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={contenido.boton}
                  disabled={mandando}
                  onChange={(e) => cambiar("boton", e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--color-ink)]"
                />
                <span className="min-w-0">
                  <span className="block font-rotulo text-[11.5px] tracking-[0.06em] uppercase">
                    Sumar el botón «Ver mi plan de pagos»
                  </span>
                  <span className="nota block text-[11.5px]">
                    Lleva al plan de cada familia, sin que tenga que entrar con su
                    cuenta.
                  </span>
                </span>
              </label>
              )}
            </div>
          </div>

          {/* ------------------------------------------------- vista previa */}
          <div className="min-w-0">
            <Etiqueta>Vista previa</Etiqueta>
            <p className="nota mt-1 text-[11.5px]">
              Así le llega a la familia de {muestra.alumno} ({muestra.curso}).
            </p>
            <VistaEscalada html={vista.html} />
            <p className="nota mt-1.5 text-[11.5px]">
              Asunto: <span className="text-ink">{vista.asunto}</span>
            </p>
          </div>

          {/* ------------------------------------------------------- enviar */}
          <div className="border-t border-gray-20 pt-4 lg:col-span-2">
            {lista.length === 0 ? (
              <p className="nota">Elegí al menos un curso.</p>
            ) : alcance.isPending ? (
              <p className="nota">Contando a quiénes les llega…</p>
            ) : (
              <p className="text-[13.5px]">
                Le llega a <strong className="font-semibold">{familias}</strong>{" "}
                {familias === 1 ? "familia" : "familias"} ({pares.length}{" "}
                {pares.length === 1 ? "dirección" : "direcciones"})
                {descartes.length > 0 && (
                  <span className="nota">
                    {" "}· quedan afuera{" "}
                    {descartes.map(([motivo, n]) => `${n} ${motivo}`).join(", ")}
                  </span>
                )}
                {estimado.data?.termina && !avance && (
                  <span className="nota">
                    {" "}· con el ritmo de hoy, el último sale{" "}
                    {fechaHora(estimado.data.termina)}
                  </span>
                )}
              </p>
            )}

            {avance ? (
              <p className="nota mt-3">
                {mandando
                  ? `Programando ${avance.hechos} de ${avance.total}…`
                  : `Listo: ${avance.enviados} en cola.`}
                {avance.fallados.length > 0 &&
                  ` ${avance.fallados.length} sin salir: ${avance.fallados
                    .slice(0, 3)
                    .map((f) => `${f.alumno} (${f.motivo})`)
                    .join(", ")}`}
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <Boton
                  disabled={!listo || pares.length === 0 || alcance.isFetching}
                  onClick={() => (confirmando ? void mandar() : setConfirmando(true))}
                >
                  {confirmando
                    ? `¿Seguro? Sale a ${pares.length} ${pares.length === 1 ? "dirección" : "direcciones"}`
                    : `Enviar a ${familias} ${familias === 1 ? "familia" : "familias"}`}
                </Boton>
                {confirmando && (
                  <BotonTexto onClick={() => setConfirmando(false)}>
                    Volver
                  </BotonTexto>
                )}
                {!listo && (
                  <span className="nota text-[11.5px]">
                    Falta el asunto o el mensaje.
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

/** El ancho al que se dibuja el mail: sus 600 px más los márgenes. */
const ANCHO_MAIL = 660;
const ALTO_VISTA = 640;

/**
 * El mail a su ancho real, achicado para entrar en la columna.
 *
 * Es lo que hace el celular con un mail de 600 px: lo achica entero en vez de
 * cortarlo. Sin esto, en una pantalla angosta la vista previa mostraba medio
 * mail con una barra para correrlo. El iframe va aislado (`sandbox` vacío):
 * no corre nada de lo que haya adentro.
 */
function VistaEscalada({ html }: { html: string }) {
  const [ancho, setAncho] = useState(ANCHO_MAIL);
  const medir = useCallback((nodo: HTMLDivElement | null) => {
    if (!nodo) return;
    const observador = new ResizeObserver(([e]) => {
      if (e) setAncho(e.contentRect.width);
    });
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);
  const escala = Math.min(1, ancho / ANCHO_MAIL);

  return (
    <div
      ref={medir}
      className="mt-2 overflow-hidden border border-gray-20 bg-white"
      style={{ height: ALTO_VISTA * escala }}
    >
      <iframe
        title="Vista previa del mail"
        srcDoc={html}
        sandbox=""
        className="block"
        style={{
          width: ANCHO_MAIL,
          height: ALTO_VISTA,
          transform: `scale(${escala})`,
          transformOrigin: "0 0",
        }}
      />
    </div>
  );
}
