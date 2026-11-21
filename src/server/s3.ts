import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { env } from "~/env";

/**
 * Capa de almacenamiento en S3.
 *
 * Extraída del sistema de media-seller-platform y recortada a lo que Halley
 * usa: subir contenido de la vitrina y volver a leerlo. El patrón es el de
 * siempre — el navegador pide una URL firmada y hace el PUT directo a S3, sin
 * que el archivo pase por nuestro servidor.
 *
 * Todo cuelga de `AWS_S3_PREFIX`: es la carpeta de este cliente adentro del
 * bucket. Cambiar esa variable manda las fotos de Halley a su propio rincón sin
 * pisar las de nadie más.
 */

let cliente: S3Client | null = null;

function s3(): S3Client {
  if (!cliente) {
    cliente = new S3Client({
      region: env.AWS_REGION,
      // Un S3 de prueba en local. Esos servidores no tienen subdominio por
      // bucket, así que el bucket va en la ruta.
      ...(env.AWS_S3_ENDPOINT
        ? { endpoint: env.AWS_S3_ENDPOINT, forcePathStyle: true }
        : {}),
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
      },
      // Sin esto el SDK agrega un checksum CRC32 a la URL firmada que el
      // navegador no puede recalcular, y S3 rechaza el PUT con 403.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }
  return cliente;
}

const bucket = () => env.AWS_S3_BUCKET ?? "";

/** Prefijo de carpeta, con la barra final asegurada. */
const prefijo = env.AWS_S3_PREFIX ? env.AWS_S3_PREFIX.replace(/\/?$/, "/") : "";

/** Antepone el prefijo del cliente a una key relativa. */
function conPrefijo(key: string) {
  if (key.startsWith(prefijo)) return key;
  return `${prefijo}${key}`;
}

/** ¿Están las variables para operar contra S3? Si no, la subida se apaga sola. */
export function s3Configurado() {
  return Boolean(
    bucket() && env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY,
  );
}

/**
 * URL firmada para que el navegador suba el archivo directo a S3.
 *
 * El cliente TIENE que mandar el mismo Content-Type que se firmó acá, o S3
 * rechaza con 403.
 */
export async function urlDeSubida(
  key: string,
  contentType: string,
  expiraSeg = 300,
) {
  const cmd = new PutObjectCommand({
    Bucket: bucket(),
    Key: conPrefijo(key),
    ContentType: contentType,
  });
  const url = await getSignedUrl(s3(), cmd, { expiresIn: expiraSeg });
  return { url, key };
}

/**
 * A dónde apuntar para leer un objeto.
 *
 * Con CloudFront configurado devuelve la URL del CDN —cacheada en el borde, con
 * egress más barato que sacar de S3 en cada visita— y sin firmar, porque la
 * sirve el CDN. Sin CloudFront, se cae a una URL firmada de S3 directo, que es
 * lo que había: funciona igual, sale un poco más caro.
 */
export async function urlDeLectura(key: string, expiraSeg = 3600) {
  if (!key || !bucket()) return null;

  if (env.CLOUDFRONT_DOMAIN) {
    const dominio = env.CLOUDFRONT_DOMAIN.replace(/^https?:\/\//, "").replace(
      /\/$/,
      "",
    );
    return `https://${dominio}/${conPrefijo(key)}`;
  }

  const cmd = new GetObjectCommand({ Bucket: bucket(), Key: conPrefijo(key) });
  return getSignedUrl(s3(), cmd, { expiresIn: expiraSeg });
}

/**
 * URL firmada de S3, sin pasar nunca por CloudFront.
 *
 * Es para el material privado de las familias: a diferencia de la vitrina, esto
 * no puede caer en un CDN abierto y cacheable, porque cualquiera con la URL lo
 * vería. Siempre se firma, vence rápido, y quien pide ya pasó por el chequeo de
 * permiso.
 *
 * Con `descargar` se fuerza la descarga con el nombre original en vez de abrir
 * en el navegador.
 */
export async function urlPrivada(
  key: string,
  opciones?: { descargar?: string; expiraSeg?: number },
) {
  if (!key || !bucket()) return null;
  const cmd = new GetObjectCommand({
    Bucket: bucket(),
    Key: conPrefijo(key),
    ...(opciones?.descargar
      ? {
          ResponseContentDisposition: `attachment; filename="${opciones.descargar.replace(/"/g, "")}"`,
        }
      : {}),
  });
  return getSignedUrl(s3(), cmd, { expiresIn: opciones?.expiraSeg ?? 900 });
}

/**
 * Sube un archivo desde el servidor.
 *
 * Lo normal en Halley es que suba el navegador con una URL firmada. Esto es
 * para lo que el servidor trae de otro lado (las fotos de Instagram), que no
 * pasa por ningún navegador. Va con caché larga: la key es por foto y una foto
 * no cambia.
 */
export async function subirObjeto(
  key: string,
  cuerpo: Uint8Array,
  contentType: string,
) {
  await s3().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: conPrefijo(key),
      Body: cuerpo,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
}

/** Borra objetos. Ignora entradas vacías. */
export async function borrarObjetos(keys: string[]) {
  const objetivos = keys.filter(Boolean);
  await Promise.all(
    objetivos.map((k) =>
      s3().send(
        new DeleteObjectCommand({ Bucket: bucket(), Key: conPrefijo(k) }),
      ),
    ),
  );
}

/** True si el objeto existe. False ante cualquier error, incluido el 404. */
export async function objetoExiste(key: string) {
  try {
    await s3().send(
      new HeadObjectCommand({ Bucket: bucket(), Key: conPrefijo(key) }),
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Los primeros bytes de un objeto, sin bajarlo entero.
 *
 * Se usa para leerle las medidas a una foto: el ancho y el alto viven en el
 * encabezado, así que pedir el principio alcanza y una foto de ocho megas
 * cuesta lo que cuesta una de cien kilobytes.
 *
 * Devuelve null ante cualquier error, incluido que el objeto no exista: quien
 * llama está completando un dato que se puede no tener, no haciendo algo que
 * tenga que salir bien.
 */
export async function primerosBytes(key: string, cuantos: number) {
  try {
    const salida = await s3().send(
      new GetObjectCommand({
        Bucket: bucket(),
        Key: conPrefijo(key),
        Range: `bytes=0-${cuantos - 1}`,
      }),
    );
    const cuerpo = await salida.Body?.transformToByteArray();
    return cuerpo ?? null;
  } catch {
    return null;
  }
}
