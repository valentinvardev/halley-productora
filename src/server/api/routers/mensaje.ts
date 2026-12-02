import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { adminProcedure, createTRPCRouter } from "~/server/api/trpc";
import {
  ErrorMensaje,
  TIPOS_IMAGEN_MENSAJE,
  alcanceDeMensaje,
  colegiosParaMensajes,
  confirmarImagen,
  mandarTanda,
  urlParaSubirImagen,
} from "~/server/mensajes";

/** Cuántas direcciones entran en una tanda. Las mismas que el envío en masa. */
export const TANDA_MENSAJE = 25;

const eleccion = z
  .array(
    z.object({
      grupoId: z.string().min(1).max(64),
      carpetas: z.array(z.string().min(1).max(64)).max(100).nullable(),
    }),
  )
  .max(100);

const contenido = z
  .object({
    asunto: z.string().trim().min(1).max(150),
    titulo: z.string().trim().max(150),
    mensaje: z.string().trim().max(5000),
    boton: z.boolean(),
    imagen: z
      .object({
        id: z.string().uuid(),
        posicion: z.enum(["banner", "cuerpo", "sola"]),
        enlace: z
          .string()
          .trim()
          .max(500)
          .refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), "El link tiene que empezar con http:// o https://"),
      })
      .nullable(),
  })
  // El texto hace falta salvo en el flyer solo, que es la imagen y nada más.
  .refine((c) => c.imagen?.posicion === "sola" || c.mensaje.length > 0, {
    message: "Falta el mensaje",
    path: ["mensaje"],
  });

/** Los errores que el panel puede mostrar tal cual. */
async function conMensaje<T>(trabajo: () => Promise<T>) {
  try {
    return await trabajo();
  } catch (e) {
    if (e instanceof ErrorMensaje) {
      throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
    }
    throw e;
  }
}

/** Mensajes del admin para los cursos de un colegio. Ver `mensajes.ts`. */
export const mensajeRouter = createTRPCRouter({
  colegios: adminProcedure.query(() => colegiosParaMensajes()),

  destinatarios: adminProcedure
    .input(z.object({ eleccion }))
    .query(({ input }) => alcanceDeMensaje(input.eleccion)),

  /** Firma la subida de la imagen. El navegador hace el PUT directo a S3. */
  urlDeSubidaImagen: adminProcedure
    .input(z.object({ contentType: z.enum(TIPOS_IMAGEN_MENSAJE) }))
    .mutation(({ input }) => conMensaje(() => urlParaSubirImagen(input.contentType))),

  confirmarImagen: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(({ input }) => conMensaje(() => confirmarImagen(input.id))),

  tanda: adminProcedure
    .input(
      z.object({
        pares: z
          .array(z.object({ alumnoId: z.string(), email: z.string().email() }))
          .min(1)
          .max(TANDA_MENSAJE),
        contenido,
      }),
    )
    .mutation(({ input }) => conMensaje(() => mandarTanda(input.pares, input.contenido))),
});
