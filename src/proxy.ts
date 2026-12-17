import { NextResponse, type NextRequest } from "next/server";

import { hasLoopbackHost } from "./lib/prototype/loopback";

// Barrera temporal del prototipo; no sustituye autenticación ni autorización.
// Next.js puede reconstruir nextUrl con localhost: validar también el Host recibido.
export function proxy(request: NextRequest) {
  const enabled =
    process.env.NODE_ENV === "development" ||
    process.env.ICIC_LOCAL_PROTOTYPE === "true";
  const localHost = hasLoopbackHost(request.headers);

  if (!enabled || !localHost) {
    return new NextResponse(
      "El prototipo administrativo está disponible únicamente en el entorno local.",
      {
        status: 403,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      },
    );
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
