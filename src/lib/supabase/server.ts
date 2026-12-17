import "server-only";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { getPrototypeSettings } from "@/lib/prototype/data-policy";
import type { Database } from "./database.types";

// Reemplazar por sesión/permisos antes de exponer el prototipo.
export async function getPrototypeDatabase(mutation = false) {
  const settings = getPrototypeSettings(process.env, await headers(), mutation);
  return createClient<Database>(settings.url, settings.secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
}
