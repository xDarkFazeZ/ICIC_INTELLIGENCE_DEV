"use server";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { portalBlock } from "../portal-visibility";
import { EditionRepository } from "../repository";

/** Muestra u oculta el grupo en el portal. No cambia inscripciones ni enlaces de seguimiento. */
export async function setPortalVisibility(id: string, show: boolean) {
  const db = await getPrototypeDatabase(true);
  if (!z.uuid().safeParse(id).success || typeof show !== "boolean") redirect("/admin/ediciones");
  let saved = false;
  try {
    // La página pudo quedar abierta: las condiciones se revisan otra vez al publicar.
    const edition = show ? await new EditionRepository(db).detail(id) : null;
    if (!show || (edition && !portalBlock(edition))) {
      const { data, error } = await db.from("course_editions").update({ portal_interest_enabled: show })
        .eq("id", id).is("archived_at", null).select("id").abortSignal(AbortSignal.timeout(15000));
      saved = !error && data.length === 1;
    }
  } catch (error) {
    unstable_rethrow(error);
  }
  if (saved) {
    revalidatePath("/admin", "layout");
    for (const path of ["/", "/cursos", "/calendario", "/solicitudes"]) revalidatePath(path);
    revalidatePath("/cursos/[slug]", "page");
  }
  redirect("/admin/ediciones/" + id + "?resultado=" + (!saved ? "portal-error" : show ? "portal-visible" : "portal-oculto"));
}
