import { NextResponse } from "next/server";

import { env } from "~/env";
import { keyDeImagenMensaje } from "~/server/mensajes";
import { urlDeLectura } from "~/server/s3";

export const runtime = "nodejs";

/**
 * La imagen de un mensaje del admin: un banner o un flyer.
 *
 * Es la dirección que lleva el mail, fija y de Halley, como la de las fotos
 * de Instagram. No consulta la base: la key sale del id, y el id tiene que
 * tener forma de UUID, así no hay forma de pedir otra cosa. Las imágenes no se
 * borran: los mails que ya salieron las siguen mostrando.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) {
    return new NextResponse("No encontrado", { status: 404 });
  }
  const url = await urlDeLectura(keyDeImagenMensaje(id), 3600);
  if (!url) return new NextResponse("No encontrado", { status: 404 });
  return NextResponse.redirect(url, {
    status: 307,
    headers: {
      "Cache-Control": env.CLOUDFRONT_DOMAIN
        ? "public, max-age=86400"
        : "private, max-age=1800",
    },
  });
}
