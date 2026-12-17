import { hasLoopbackHost } from "./loopback";

export type PrototypeEnvironment = {
  NODE_ENV?: string;
  ICIC_LOCAL_PROTOTYPE?: string;
  ICIC_DATA_ENV?: string;
  ICIC_SUPABASE_DEV_PROJECT_REF?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string;
};
export class PrototypeAccessError extends Error {
  constructor() {
    super(
      "La conexión de datos requiere el prototipo local y un proyecto Supabase DEV confirmado. Revisa la configuración del servidor.",
    );
    this.name = "PrototypeAccessError";
  }
}
export function getPrototypeSettings(
  env: PrototypeEnvironment,
  requestHeaders: Pick<Headers, "get">,
  mutation = false,
) {
  const allowedRuntime =
    env.NODE_ENV === "development" || env.ICIC_LOCAL_PROTOTYPE === "true";
  if (
    !allowedRuntime ||
    env.ICIC_DATA_ENV !== "development" ||
    !hasLoopbackHost(requestHeaders)
  )
    throw new PrototypeAccessError();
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
