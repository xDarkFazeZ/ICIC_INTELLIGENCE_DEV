import { hasLoopbackHost } from "./loopback";

export type PrototypeEnvironment = {
  NODE_ENV?: string;
  VERCEL?: string;
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  ICIC_VERCEL_DEV?: string;
  ICIC_LOCAL_PROTOTYPE?: string;
  ICIC_DATA_ENV?: string;
  ICIC_SUPABASE_DEV_PROJECT_REF?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string;
};
export class PrototypeAccessError extends Error {
  constructor() {
    super(
      "No se pudo conectar al servicio de datos. Contacta al administrador.",
    );
    this.name = "PrototypeAccessError";
  }
}
export function allowsAppRequest(env: PrototypeEnvironment, headers: Pick<Headers, "get">) {
  if (env.ICIC_DATA_ENV !== "development") return false;
  if (env.VERCEL !== "1" || env.VERCEL_ENV === "development") {
    return (env.NODE_ENV === "development" || env.ICIC_LOCAL_PROTOTYPE === "true")
      && hasLoopbackHost(headers);
  }
  if (env.ICIC_VERCEL_DEV !== "true" ||
      (env.VERCEL_ENV !== "preview" && env.VERCEL_ENV !== "production")) return false;

  const host = headers.get("host")?.toLowerCase();
  const forwarded = headers.get("x-forwarded-host")?.toLowerCase();
  const domains = [env.VERCEL_URL, env.VERCEL_BRANCH_URL];
  if (env.VERCEL_ENV === "production") domains.push(env.VERCEL_PROJECT_PRODUCTION_URL);
  return !!host && (!forwarded || forwarded === host)
    && headers.get("x-forwarded-proto") === "https"
    && domains.some(domain => domain?.toLowerCase() === host);
}

export function getPrototypeSettings(
  env: PrototypeEnvironment,
  requestHeaders: Pick<Headers, "get">,
  mutation = false,
) {
  if (!allowsAppRequest(env, requestHeaders)) throw new PrototypeAccessError();
  const projectRef = env.ICIC_SUPABASE_DEV_PROJECT_REF;
  if (
    !projectRef ||
    !/^[a-z0-9]{20}$/.test(projectRef) ||
    !env.NEXT_PUBLIC_SUPABASE_URL ||
    !env.SUPABASE_SECRET_KEY
  )
    throw new PrototypeAccessError();
  let url: URL;
  try {
    url = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
  } catch {
    throw new PrototypeAccessError();
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== projectRef + ".supabase.co" ||
    url.username ||
    url.password ||
    url.port ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new PrototypeAccessError();
  if (mutation) {
    let origin: URL;
    try {
      origin = new URL(requestHeaders.get("origin") ?? "");
    } catch {
      throw new PrototypeAccessError();
    }
    if (
      (env.VERCEL === "1" && env.VERCEL_ENV !== "development" && origin.protocol !== "https:") ||
      !["http:", "https:"].includes(origin.protocol) ||
      origin.host.toLowerCase() !==
        (requestHeaders.get("host") ?? "").toLowerCase() ||
      origin.username ||
      origin.password ||
      origin.pathname !== "/" ||
      origin.search ||
      origin.hash
    )
      throw new PrototypeAccessError();
  }
  return { url: url.origin, secretKey: env.SUPABASE_SECRET_KEY, projectRef };
}
