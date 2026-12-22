import "server-only";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { getPrototypeSettings } from "@/lib/prototype/data-policy";
import type { Database } from "./database.types";

import { cache } from "react";
import { redirect } from "next/navigation";

export async function getPrototypeDatabase(mutation = false) {
  await requireAdmin();
  return getPortalDatabase(mutation);
}

// Only for public offerings and the public interest submission.
export async function getPortalDatabase(mutation = false) {
  await io();
  const settings = getPrototypeSettings(process.env, await headers(), mutation);
  const { createClient } = await import("@supabase/supabase-js");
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

export async function isActiveAdmin(userId: string) {
  const db = await getPortalDatabase();
  const { data, error } = await db.from("staff_profiles")
    .select("id").eq("id", userId).eq("active", true).eq("role", "admin")
    .abortSignal(AbortSignal.timeout(10000)).maybeSingle();
  if (error) throw new Error("ADMIN_PROFILE_UNAVAILABLE");
  return data !== null;
}

// React cache only deduplicates checks within the current server request.
export const requireAdmin = cache(async () => {
  // Supabase checks token expiration against the clock at request time.
  await io();
  const jar = await cookies();
  const { authClient } = await import("../admin/session");
  const client = authClient(await headers(), {
    getAll: () => jar.getAll(),
    // Token refresh is persisted by the proxy, never during rendering.
    setAll: () => {},
  });
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user || !(await isActiveAdmin(user.id))) redirect("/login");
  return user.id;
});
