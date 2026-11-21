import { NextResponse } from "next/server";

import { env } from "~/env";
import { urlDeLectura } from "~/server/s3";

export const runtime = "nodejs";

/**
 * La foto de un post de Instagram, copiada a S3.
 *
 * Es la dirección que llevan los mails: fija, de Halley, y no la de Instagram,
 * que vence en horas. Redirige al objeto como `/api/contenido`. No consulta la
 * base: la key sale del id, y las fotos no se borran, así un mail viejo sigue
 * mostrando un post que ya no está entre los últimos.
 *
 * El id tiene que ser sólo dígitos (así son los de Instagram): con eso no hay
 * forma de pedir otra cosa que una foto de esta carpeta.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^\d{1,30}$/.test(id)) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const url = await urlDeLectura(`instagram/${id}.jpg`, 3600);
  if (!url) return new NextResponse("No encontrado", { status: 404 });

  return NextResponse.redirect(url, {
    status: 307,
    headers: {
      // Con CloudFront la dirección de atrás es fija y pública; firmada, vence
      // en una hora y no se puede guardar más que eso.
      "Cache-Control": env.CLOUDFRONT_DOMAIN
        ? "public, max-age=86400"
        : "private, max-age=1800",
    },
  });
}
