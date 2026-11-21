import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { adminProcedure, createTRPCRouter } from "~/server/api/trpc";
import {
  CORREOS_INSTAGRAM,
  ErrorInstagram,
  conectarInstagram,
  desconectarInstagram,
  estadoInstagram,
  guardarPreferencias,
  ocultarPost,
  sincronizarInstagram,
} from "~/server/instagram";

const IDS_CORREOS = CORREOS_INSTAGRAM.map((c) => c.id) as [
  (typeof CORREOS_INSTAGRAM)[number]["id"],
  ...(typeof CORREOS_INSTAGRAM)[number]["id"][],
];

/** La sección de Instagram de los mails, desde Textos de los mails. */
export const instagramRouter = createTRPCRouter({
  estado: adminProcedure.query(() => estadoInstagram()),

  conectar: adminProcedure
    .input(z.object({ token: z.string().trim().min(20).max(2000) }))
    .mutation(async ({ input }) => {
      try {
        return await conectarInstagram(input.token);
      } catch (e) {
        if (e instanceof ErrorInstagram) {
          throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
        }
        throw e;
      }
    }),

  desconectar: adminProcedure.mutation(async () => {
    await desconectarInstagram();
    return { ok: true };
  }),

  actualizar: adminProcedure.mutation(() => sincronizarInstagram()),

  ocultar: adminProcedure
    .input(z.object({ id: z.string().regex(/^\d+$/), oculto: z.boolean() }))
    .mutation(async ({ input }) => {
      await ocultarPost(input.id, input.oculto);
      return { ok: true };
    }),

  guardar: adminProcedure
    .input(
      z.object({
        cantidad: z.union([z.literal(3), z.literal(6)]),
        correos: z.array(z.enum(IDS_CORREOS)),
      }),
    )
    .mutation(async ({ input }) => {
      await guardarPreferencias(input);
      return { ok: true };
    }),
});
