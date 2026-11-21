import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Specify your server-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars.
   */
  server: {
    DATABASE_URL: z.string().url(),
    DIRECT_URL: z.string().url(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),

    /** Clave del panel de administración. Una sola cuenta, sin usuarios. */
    ADMIN_PASSWORD: z.string().min(1).default("halley"),
    /** Casilla de Halley que recibe el aviso de cada pago. */
    ADMIN_EMAIL: z.string().email().default("admin@halleyproducciones.com"),

    /**
     * "mock" genera CVU/alias localmente y habilita el simulador de
     * transferencias. "real" apunta a la Customers API de Talo.
     */
    TALO_MODE: z.enum(["mock", "real"]).default("mock"),
    TALO_API_URL: z.string().url().default("https://api.talo.com.ar"),
    /**
     * Credenciales de Talo. No hay una API key fija: se canjean estas tres por
     * un token que dura una hora, y ese token es el que firma cada llamada.
     */
    TALO_CLIENT_ID: z.string().optional(),
    TALO_CLIENT_SECRET: z.string().optional(),
    TALO_USER_ID: z.string().optional(),

    /**
     * "mock" simula el ida y vuelta de Checkout Pro con una pantalla demo, sin
     * plata real. "real" crea preferencias contra la API de Mercado Pago con el
     * token de cada socio (guardado en su CuentaPago). El token NO va acá: es
     * por cuenta, no global.
     */
    MP_MODE: z.enum(["mock", "real"]).default("mock"),

    /**
     * Credenciales de la aplicación de Mercado Pago, para vincular la cuenta de
     * cada socio con el botón "Conectar" en vez de que nos pase un token a mano.
     *
     * Son de la app de Halley, no de ningún socio: identifican quién pide el
     * permiso. El token de cada socio llega por OAuth y se guarda en su
     * CuentaPago. Sin estas dos, el botón no aparece y queda la carga manual.
     */
    MP_CLIENT_ID: z.string().optional(),
    MP_CLIENT_SECRET: z.string().optional(),

    /**
     * Clave secreta que firma las notificaciones de Mercado Pago.
     *
     * Se copia de la configuración de webhooks de la aplicación. Con esto puesto
     * se exige y verifica la firma de cada aviso; sin esto, se procesan igual
     * —el pago se confirma contra la API de MP de todos modos—, pero se pierde
     * la primera barrera contra avisos inventados.
     */
    MP_WEBHOOK_SECRET: z.string().optional(),

    /**
     * Habilita las herramientas de demostración: el simulador de transferencias,
     * la confirmación de pagos falsos y el link de acceso mostrado en pantalla.
     *
     * SON PUERTAS ABIERTAS: con esto encendido, cualquiera puede darse por
     * pagado sin transferir y entrar sin pasar por el email. Por eso en
     * producción están apagadas salvo que se enciendan a propósito acá, y fuera
     * de producción quedan disponibles para poder mostrar el recorrido.
     */
    DEMO_ABIERTA: z
      .enum(["si", "no"])
      .optional()
      .transform((v) => v === "si"),

    /**
     * "bandeja" registra los emails sin enviarlos (modo demo).
     * "resend" además los manda de verdad — requiere RESEND_API_KEY.
     * En los dos casos quedan guardados y visibles en el panel.
     */
    /**
     * Cómo entran las familias.
     * "enlace" — se manda un link de un solo uso al email y se canjea. Es el
     *   default y lo único aceptable en producción.
     * "directo" — con el email alcanza: entra en el momento. Sirve para mostrar
     *   el recorrido sin depender de una casilla, pero es un ingreso a la cuenta
     *   de cualquiera con sólo saber su dirección. En producción se ignora
     *   salvo que además se abra DEMO_ABIERTA.
     */
    AUTH_PADRES: z.enum(["directo", "enlace"]).default("enlace"),

    EMAIL_MODE: z.enum(["bandeja", "resend"]).default("bandeja"),
    RESEND_API_KEY: z.string().optional(),
    /** Remitente verificado en Resend. */
    EMAIL_FROM: z.string().default("Halley Producciones <onboarding@resend.dev>"),
    /**
     * A dónde van las respuestas cuando una familia contesta un aviso.
     *
     * El remitente suele ser una dirección del dominio verificado en Resend que
     * no tiene casilla: si alguien responde ahí, la respuesta se pierde. Esta
     * variable manda las respuestas a un buzón que Halley sí lee. Si no se
     * define, se usa ADMIN_EMAIL, que ya es la casilla que recibe los avisos.
     */
    EMAIL_REPLY_TO: z.string().email().optional(),
    /**
     * La clave que firma los avisos de entrega de Resend (rebotes, quejas).
     *
     * Normalmente no hace falta: el botón "Conectar" de Dominios y entrega
     * crea el webhook en Resend y guarda la clave en la base. Esta variable es
     * para quien prefiera crearlo a mano desde el panel de Resend.
     */
    RESEND_WEBHOOK_SECRET: z.string().optional(),

    /**
     * AWS S3 — donde vive el contenido de la vitrina.
     *
     * Todas opcionales: sin ellas la subida se apaga sola y la landing sigue
     * mostrando las imágenes de relleno. AWS_S3_PREFIX es la carpeta de este
     * cliente dentro del bucket — cambiarla aísla las fotos de Halley de las de
     * cualquier otro proyecto que comparta el mismo bucket.
     */
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),
    AWS_REGION: z.string().default("us-east-2"),
    AWS_S3_BUCKET: z.string().optional(),
    AWS_S3_PREFIX: z.string().optional(),
    /**
     * Otro servidor compatible con S3 en vez de AWS. Sólo para probar en local
     * sin tocar el bucket de verdad; en producción va vacía.
     */
    AWS_S3_ENDPOINT: z.string().url().optional(),
    /**
     * Dominio de CloudFront delante del bucket. Si está, el contenido se sirve
     * por el CDN —cacheado en el borde y con egress más barato— en vez de
     * salir de S3 directo. Sin esto, se cae a URLs firmadas de S3.
     */
    CLOUDFRONT_DOMAIN: z.string().optional(),
    /** Reservado para invalidar la caché del CDN; hoy no se usa. */
    CLOUDFRONT_DISTRIBUTION_ID: z.string().optional(),
    /**
     * La API de Instagram, de donde salen los posts de la sección de los mails.
     * Se cambia sólo para probar contra un servidor falso.
     */
    INSTAGRAM_API_URL: z.string().url().default("https://graph.instagram.com"),
  },

  /**
   * Specify your client-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars. To expose them to the client, prefix them with
   * `NEXT_PUBLIC_`.
   */
  client: {
    /** Base para armar los links personales de cada padre. */
    NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  },

  /**
   * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
   * middlewares) or client-side so we need to destruct manually.
   */
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    DIRECT_URL: process.env.DIRECT_URL,
    NODE_ENV: process.env.NODE_ENV,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    TALO_MODE: process.env.TALO_MODE,
    TALO_API_URL: process.env.TALO_API_URL,
    TALO_CLIENT_ID: process.env.TALO_CLIENT_ID,
    TALO_CLIENT_SECRET: process.env.TALO_CLIENT_SECRET,
    TALO_USER_ID: process.env.TALO_USER_ID,
    MP_MODE: process.env.MP_MODE,
    MP_CLIENT_ID: process.env.MP_CLIENT_ID,
    MP_CLIENT_SECRET: process.env.MP_CLIENT_SECRET,
    MP_WEBHOOK_SECRET: process.env.MP_WEBHOOK_SECRET,
    DEMO_ABIERTA: process.env.DEMO_ABIERTA,
    AUTH_PADRES: process.env.AUTH_PADRES,
    EMAIL_MODE: process.env.EMAIL_MODE,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_REPLY_TO: process.env.EMAIL_REPLY_TO,
    RESEND_WEBHOOK_SECRET: process.env.RESEND_WEBHOOK_SECRET,
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
    AWS_REGION: process.env.AWS_REGION,
    AWS_S3_BUCKET: process.env.AWS_S3_BUCKET,
    AWS_S3_PREFIX: process.env.AWS_S3_PREFIX,
    AWS_S3_ENDPOINT: process.env.AWS_S3_ENDPOINT,
    CLOUDFRONT_DOMAIN: process.env.CLOUDFRONT_DOMAIN,
    CLOUDFRONT_DISTRIBUTION_ID: process.env.CLOUDFRONT_DISTRIBUTION_ID,
    INSTAGRAM_API_URL: process.env.INSTAGRAM_API_URL,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
  /**
   * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
   * useful for Docker builds.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  /**
   * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
   * `SOME_VAR=''` will throw an error.
   */
  emptyStringAsUndefined: true,
});
