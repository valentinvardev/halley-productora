import { avisoRouter } from "~/server/api/routers/aviso";
import { transaccionRouter } from "~/server/api/routers/transaccion";
import { accesoSinEnlaceRouter } from "~/server/api/routers/acceso-sin-enlace";
import { ajusteRouter } from "~/server/api/routers/ajuste";
import { apiExternaRouter } from "~/server/api/routers/api-externa";
import { instagramRouter } from "~/server/api/routers/instagram";
import { mensajeRouter } from "~/server/api/routers/mensaje";
import { alumnoRouter } from "~/server/api/routers/alumno";
import { colegioRouter } from "~/server/api/routers/colegio";
import { envioRouter } from "~/server/api/routers/envio";
import { subgrupoRouter } from "~/server/api/routers/subgrupo";
import { catalogoRouter } from "~/server/api/routers/catalogo";
import { contenidoRouter } from "~/server/api/routers/contenido";
import { correoRouter } from "~/server/api/routers/correo";
import { cuentaPagoRouter } from "~/server/api/routers/cuenta-pago";
import { cuentaRouter } from "~/server/api/routers/cuenta";
import { demoRouter } from "~/server/api/routers/demo";
import { galeriaRouter } from "~/server/api/routers/galeria";
import { grupoRouter } from "~/server/api/routers/grupo";
import { notificacionRouter } from "~/server/api/routers/notificacion";
import { pagoRouter } from "~/server/api/routers/pago";
import { paqueteRouter } from "~/server/api/routers/paquete";
import { presupuestoRouter } from "~/server/api/routers/presupuesto";
import { publicoRouter } from "~/server/api/routers/publico";
import { valoracionRouter } from "~/server/api/routers/valoracion";
import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  grupo: grupoRouter,
  alumno: alumnoRouter,
  subgrupo: subgrupoRouter,
  colegio: colegioRouter,
  envio: envioRouter,
  cuenta: cuentaRouter,
  publico: publicoRouter,
  pago: pagoRouter,
  notificacion: notificacionRouter,
  correo: correoRouter,
  demo: demoRouter,
  contenido: contenidoRouter,
  accesoSinEnlace: accesoSinEnlaceRouter,
  ajuste: ajusteRouter,
  apiExterna: apiExternaRouter,
  instagram: instagramRouter,
  mensaje: mensajeRouter,
  transaccion: transaccionRouter,
  aviso: avisoRouter,
  cuentaPago: cuentaPagoRouter,
  galeria: galeriaRouter,
  presupuesto: presupuestoRouter,
  catalogo: catalogoRouter,
  paquete: paqueteRouter,
  valoracion: valoracionRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.grupo.listar();
 */
export const createCaller = createCallerFactory(appRouter);
