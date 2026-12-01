import { NextResponse } from "next/server";

import { env } from "~/env";
import { keyDeFoto } from "~/server/instagram";
import { urlDeLectura } from "~/server/s3";

export const runtime = "nodejs";

/**
 * Una foto de la sección de Instagram de los mails.
 *
 * Es la dirección que llevan los mails: fija y de Halley. Redirige al objeto
 * como `/api/contenido`. No consulta la base, porque la key sale del id, y
 * las fotos quitadas de la sección no se borran: un mail viejo sigue
 * mostrando las que llevaba.
 *
 * El id tiene que tener forma de UUID: con eso no hay manera de pedir otra
 * cosa que una foto de esta carpeta.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const url = await urlDeLectura(keyDeFoto(id), 3600);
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
