import "server-only";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getPortalDatabase } from "@/lib/supabase/server";
import { POSTER_BUCKET, posterUrl, type Poster } from "../poster";

export async function listPosters(db: SupabaseClient<Database>, month: string) {
  const { data, error } = await db.storage.from(POSTER_BUCKET)
    .list(month, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  if (error) throw error;
  return data.map((file) => file.name);
}

/** La más reciente del mes; null si no hay y undefined si no se pudo consultar. */
export async function getPoster(month: string): Promise<Poster | null | undefined> {
  const db = await getPortalDatabase();
  try {
    for (const name of await listPosters(db, month)) {
      const url = posterUrl(month, name);
      if (url) return { name, url };
    }
    return null;
  } catch {
    // La imagen es un complemento: el calendario se muestra aunque falle.
    console.warn("No se pudo consultar la imagen del calendario", month);
    return undefined;
  }
}

/** Convierte a WebP sin metadatos y con tamaño suficiente para leer el texto. */
export async function encodePoster(file: File) {
  const source = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000 });
  const { format } = await source.metadata();
  if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new Error("INVALID_IMAGE");
  return source.rotate()
    .resize({ width: 1600, height: 2400, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#fff" })
    .webp({ quality: 88 })
    .toBuffer();
}
