import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { adminProcedure, createTRPCRouter } from "~/server/api/trpc";
import {
  CORREOS_INSTAGRAM,
  ErrorFoto,
  TIPOS_FOTO,
  agregarFoto,
  elegirDeLaVitrina,
  estadoInstagram,
  fotosDeLaVitrina,
  guardarCorreos,
  quitarFoto,
  urlParaSubirFoto,
} from "~/server/instagram";

const IDS_CORREOS = CORREOS_INSTAGRAM.map((c) => c.id) as [
  (typeof CORREOS_INSTAGRAM)[number]["id"],
  ...(typeof CORREOS_INSTAGRAM)[number]["id"][],
];
const id = z.string().uuid();

/** Los errores que el panel puede mostrar tal cual. */
async function conMensaje<T>(trabajo: () => Promise<T>) {
  try {
    return await trabajo();
  } catch (e) {
    if (e instanceof ErrorFoto) {
      throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
    }
    throw e;
  }
}

/** La sección de Instagram de los mails, desde Textos de los mails. */
export const instagramRouter = createTRPCRouter({
  estado: adminProcedure.query(() => estadoInstagram()),

  /** Firma la subida. El navegador hace el PUT directo a S3, como el sonido. */
  urlDeSubida: adminProcedure
    .input(z.object({ contentType: z.enum(TIPOS_FOTO) }))
    .mutation(({ input }) => conMensaje(() => urlParaSubirFoto(input.contentType))),

  agregar: adminProcedure
    .input(z.object({ id }))
    .mutation(({ input }) => conMensaje(() => agregarFoto(input.id))),

  /** Las fotos de la vitrina que se pueden elegir. */
  vitrina: adminProcedure.query(() => fotosDeLaVitrina()),

  elegir: adminProcedure
    .input(z.object({ id: z.string().min(1).max(64) }))
    .mutation(({ input }) => conMensaje(() => elegirDeLaVitrina(input.id))),

  quitar: adminProcedure
    .input(z.object({ id: z.string().min(1).max(64) }))
    .mutation(async ({ input }) => {
      await quitarFoto(input.id);
      return { ok: true };
    }),

  guardarCorreos: adminProcedure
    .input(z.object({ correos: z.array(z.enum(IDS_CORREOS)) }))
    .mutation(async ({ input }) => {
      await guardarCorreos(input.correos);
      return { ok: true };
    }),
});
