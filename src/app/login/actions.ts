"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { actionAuth } from "@/lib/admin/auth";
import { isActiveAdmin } from "@/lib/supabase/server";

export async function login(_state: string, form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const denied = "Revisa tu correo y contraseña o solicita acceso al administrador.";
  if (!email || !password) return denied;
  try {
    const client = await actionAuth();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      if (error?.status === 429) return "Demasiados intentos. Intenta de nuevo en unos minutos.";
      return denied;
    }
    if (!(await isActiveAdmin(data.user.id))) {
      await client.auth.signOut({ scope: "local" });
      return denied;
    }
  } catch (error) {
    unstable_rethrow(error);
    return "No se pudo verificar el acceso. Intenta de nuevo.";
  }
  redirect("/admin/dashboard");
}

export async function logout() {
  const client = await actionAuth();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw new Error("No se pudo cerrar la sesión. Intenta de nuevo.");
  redirect("/login");
}
