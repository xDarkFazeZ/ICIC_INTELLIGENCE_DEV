"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { isMonth } from "@/lib/period";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { POSTER_BUCKET } from "../poster";
import { encodePoster, listPosters } from "./posters";

export type PosterState = { error?: string; done?: boolean };
const MAX_BYTES = 4 * 1024 * 1024;

function refresh() {
  revalidatePath("/calendario");
  revalidatePath("/admin/calendario");
}

export async function uploadPoster(month: string, form: FormData): Promise<PosterState> {
  try {
    const db = await getPrototypeDatabase(true);
    const file = form.get("file");
    if (!isMonth(month)) return { error: "Selecciona un mes válido." };
    if (!(file instanceof File) || !file.size || file.size > MAX_BYTES)
      return { error: "Selecciona una imagen de hasta 4 MB." };
    const bytes = await encodePoster(file).catch(() => null);
    if (!bytes) return { error: "No se pudo leer la imagen. Usa JPG, PNG o WebP." };
    const bucket = db.storage.from(POSTER_BUCKET);
    const previous = await listPosters(db, month);
    const { error } = await bucket.upload(month + "/" + crypto.randomUUID() + ".webp", bytes, {
      contentType: "image/webp", upsert: false,
    });
    if (error) return { error: "No se pudo guardar la imagen. Vuelve a intentarlo." };
    // La nueva ya es la vigente; si esta limpieza falla solo queda una copia sin usar.
    if (previous.length) {
      const { error: cleanup } = await bucket.remove(previous.map((name) => month + "/" + name));
      if (cleanup) console.warn("Imágenes anteriores por limpiar en calendarios", month);
    }
    refresh();
    return { done: true };
  } catch (error) {
    unstable_rethrow(error);
    return { error: "No se pudo comprobar el guardado. Recarga la página antes de reintentar." };
  }
}

export async function removePoster(month: string): Promise<PosterState> {
  try {
    const db = await getPrototypeDatabase(true);
    if (!isMonth(month)) return { error: "Selecciona un mes válido." };
    const names = await listPosters(db, month);
    if (names.length) {
      const { error } = await db.storage.from(POSTER_BUCKET).remove(names.map((name) => month + "/" + name));
      if (error) return { error: "No se pudo quitar la imagen. Vuelve a intentarlo." };
    }
    refresh();
    return { done: true };
  } catch (error) {
    unstable_rethrow(error);
    return { error: "No se pudo comprobar el cambio. Recarga la página antes de reintentar." };
  }
}
