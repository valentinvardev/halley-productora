import { z } from "zod";

import { adminProcedure, createTRPCRouter } from "~/server/api/trpc";
import {
  alcanceDeMensaje,
  colegiosParaMensajes,
  mandarTanda,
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

/** Mensajes del admin para los cursos de un colegio. Ver `mensajes.ts`. */
export const mensajeRouter = createTRPCRouter({
  colegios: adminProcedure.query(() => colegiosParaMensajes()),

  destinatarios: adminProcedure
    .input(z.object({ eleccion }))
    .query(({ input }) => alcanceDeMensaje(input.eleccion)),

  tanda: adminProcedure
    .input(
      z.object({
        pares: z
          .array(z.object({ alumnoId: z.string(), email: z.string().email() }))
          .min(1)
          .max(TANDA_MENSAJE),
        contenido: z.object({
          asunto: z.string().trim().min(1).max(150),
          titulo: z.string().trim().max(150),
          mensaje: z.string().trim().min(1).max(5000),
          boton: z.boolean(),
        }),
      }),
    )
    .mutation(({ input }) => mandarTanda(input.pares, input.contenido)),
});
