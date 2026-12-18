import "server-only";
import { removeImage } from "../server/images";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import {
  CourseDeletionError,
  courseDeletionReviewSchema,
  type CourseDeletionRepository,
} from "../deletion";

function fail(error: { code?: string; message?: string }): never {
  const code = error.message;
  if (code === "ICIC_COURSE_NOT_FOUND")
    throw new CourseDeletionError(
      "not_found",
      "El curso ya no está disponible. No se eliminó otro registro.",
    );
  if (code === "ICIC_DELETE_CONFLICT")
    throw new CourseDeletionError(
      "conflict",
      "El curso cambió desde la revisión. Recarga esta página y confirma de nuevo.",
    );
  if (code === "ICIC_COURSE_HAS_RELATIONS" || error.code === "23503")
    throw new CourseDeletionError(
      "blocked",
      "El curso tiene datos relacionados y no se puede eliminar. Recarga la revisión para consultar su estado actual.",
    );
  if (code === "ICIC_DELETE_CONFIRMATION_REQUIRED")
    throw new CourseDeletionError(
      "confirmation",
      "La confirmación del borrado no es válida.",
    );
  throw new CourseDeletionError(
    "database",
    error.code === "PGRST202"
      ? "La función de borrado no está disponible en esta base de datos. Revisa las migraciones de DEV."
      : "No se pudo comprobar la operación. Revisa el catálogo antes de volver a intentarlo.",
  );
}
export class SupabaseCourseDeletionRepository implements CourseDeletionRepository {
  constructor(private readonly db: SupabaseClient<Database>) {}
  async review(id: string) {
    const { data, error } = await this.db
      .rpc("icic_course_deletion_review", { p_course_id: id })
      .abortSignal(AbortSignal.timeout(15000));
    if (error) fail(error);
    const result = courseDeletionReviewSchema.safeParse(data);
    if (!result.success || result.data.course.id !== id)
      throw new CourseDeletionError(
        "database",
        "No se pudo verificar la revisión del curso. El borrado permanece bloqueado.",
      );
    if (
      result.data.can_delete !==
      Object.values(result.data.relations).every((n) => n === 0)
    )
      throw new CourseDeletionError(
        "database",
        "Los datos relacionados requieren una nueva revisión.",
      );
    return result.data;
  }
  async remove(id: string, revision: string, confirmation: string) {
    const current = await this.db
      .from("courses")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (current.error) fail(current.error);
    const { data, error } = await this.db
      .rpc("icic_delete_course", {
        p_course_id: id,
        p_revision: revision,
        p_confirmation: confirmation,
      })
      .abortSignal(AbortSignal.timeout(15000));
    if (error) fail(error);
    if (data !== id)
      throw new CourseDeletionError(
        "database",
        "No se pudo comprobar el borrado. Revisa el catálogo.",
      );
    await removeImage(this.db, id, current.data?.image_path);
    return data;
  }
}
