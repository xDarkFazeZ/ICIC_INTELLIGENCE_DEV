import { NextResponse, type NextRequest } from "next/server";

const loopbackAuthority = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i;

// Barrera temporal del prototipo; no sustituye autenticación ni autorización.
// Next.js puede reconstruir nextUrl con localhost: validar también el Host recibido.
export function proxy(request: NextRequest) {
  const enabled =
    process.env.NODE_ENV === "development" ||
    process.env.ICIC_LOCAL_PROTOTYPE === "true";
  const host = request.headers.get("host") ?? "";
  const forwardedHost = request.headers.get("x-forwarded-host");
  const localHost =
    loopbackAuthority.test(host) &&
    (forwardedHost === null || loopbackAuthority.test(forwardedHost));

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
