import { NextResponse, type NextRequest } from "next/server";

import { allowsAppRequest } from "./lib/prototype/data-policy";
import { authClient } from "./lib/admin/session";

export async function proxy(request: NextRequest) {
  if (!allowsAppRequest(process.env, request.headers)) {
    return new NextResponse(
      "Acceso restringido.",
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

  let response = NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/admin")) {
    const client = authClient(request.headers, {
      getAll: () => request.cookies.getAll(),
      setAll: (changes, responseHeaders) => {
        for (const { name, value } of changes) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of changes) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(responseHeaders)) response.headers.set(key, value);
      },
    });
    const { data, error } = await client.auth.getClaims();
    if (error || !data?.claims.sub) {
      const login = NextResponse.redirect(new URL("/login", request.url), 303);
      for (const cookie of response.cookies.getAll()) login.cookies.set(cookie);
      response = login;
    }
  }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = { matcher: ["/admin/:path*", "/login"] };
