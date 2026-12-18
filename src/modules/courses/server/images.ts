import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { CourseRecord } from "../types";
import { CourseError } from "../errors";
import { ownsImage, imageAltSchema } from "../schemas/image";
import { encodeCourseImage } from "../services/encode-image";

type DB = SupabaseClient<Database>;
type Reference = { image_path?: string | null; image_alt?: string | null };
export async function removeImage(db: DB, id: string, path?: string | null) {
  if (!ownsImage(id, path)) return;
  try {
    const { error } = await db.storage.from("course-images").remove([path]);
    if (error) throw error;
  } catch {
    console.warn("Portada pendiente de limpieza en course-images", path);
  }
}

export async function withImage<T extends CourseRecord | null>(
  db: DB,
  form: FormData | undefined,
  previous: CourseRecord | null,
  write: (fields: Reference & { id?: string }) => Promise<T>,
) {
  const intent = form?.get("image_action") ?? "keep";
  if (intent === "keep") return write({});
  const id = previous?.id ?? crypto.randomUUID();
  const old = previous?.image_path;
  if (previous && previous.image_path === undefined) throw unavailable();
  let fields: Reference = { image_path: null, image_alt: null };
  let uploaded: string | undefined;
  if (intent === "replace" || intent === "describe") {
    const alt = imageAltSchema.safeParse(form?.get("image_alt"));
    if (!alt.success)
      throw new CourseError(
        "validation",
        "Describe la portada en una línea de hasta 180 caracteres.",
      );
    if (intent === "describe") {
      if (!ownsImage(id, old))
        throw new CourseError(
          "conflict",
          "Recarga la ficha para revisar la portada.",
        );
      return write({ image_path: old, image_alt: alt.data });
    }
    const file = form?.get("image");
    if (!(file instanceof File))
      throw new CourseError("validation", "Selecciona una fotografía.");
    const bytes = await encodeCourseImage(file).catch(() => {
      throw new CourseError(
        "validation",
        "No se pudo procesar la portada. Elige otra fotografía.",
      );
    });
    if (!previous) {
      const { error } = await db
        .from("courses")
        .select("image_path,image_alt")
        .limit(0);
      if (error) throw unavailable();
    }
    const path = id + "/" + crypto.randomUUID() + ".webp";
    const { error } = await db.storage
      .from("course-images")
      .upload(path, bytes, { contentType: "image/webp", upsert: false });
    if (error)
      throw new CourseError(
        "database",
        "No se pudo subir la portada. Revisa el archivo y vuelve a intentar.",
      );
    uploaded = path;
    fields = { image_path: path, image_alt: alt.data };
  } else if (intent !== "remove" || !previous)
    throw new CourseError("validation", "Cambio de portada inválido.");
  let result: T;
  try {
    result = await write(previous ? fields : { ...fields, id });
  } catch (error) {
    // A lost response may hide a committed write. Only discard on definitive rejection.
    if (
      uploaded &&
      error instanceof CourseError &&
      error.code === "duplicate_slug"
    )
      await removeImage(db, id, uploaded);
    else if (uploaded)
      console.warn(
        "Verificar referencia de portada antes de limpiar",
        uploaded,
      );
    throw error;
  }
  if (result) await removeImage(db, id, old);
  else if (uploaded) await removeImage(db, id, uploaded);
  return result;
}
function unavailable() {
  return new CourseError(
    "database",
    "No se pudo verificar el esquema de portadas. Comprueba la migración de cursos o guarda sin portada.",
  );
}
