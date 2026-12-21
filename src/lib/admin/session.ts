import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { getPrototypeSettings } from "../prototype/data-policy";

export function authClient(request: Pick<Headers, "get">, cookies: CookieMethodsServer) {
  const { url } = getPrototypeSettings(process.env, request);
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("AUTH_NOT_CONFIGURED");
  return createServerClient(url, key, {
    cookies,
    cookieOptions: {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: request.get("x-forwarded-proto") === "https",
    },
  });
}
