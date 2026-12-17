import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import {
  EditionDeletionError,
  editionDeletionReviewSchema,
  type EditionDeletionRepository,
} from "./deletion";

function fail(error: { code?: string; message?: string }): never {
  const code = error.message;
  if (code === "ICIC_EDITION_NOT_FOUND")
    throw new EditionDeletionError(
      "not_found",
      "La edición ya no está disponible. No se eliminó otro registro.",
    );
  if (code === "ICIC_EDITION_DELETE_CONFLICT")
    throw new EditionDeletionError(
      "conflict",
      "La edición cambió desde la revisión. Recarga esta página y revisa de nuevo.",
    );
  if (code === "ICIC_EDITION_HAS_RELATIONS" || error.code === "23503")
    throw new EditionDeletionError(
      "blocked",
      "La edición ahora tiene datos relacionados. Recarga la revisión; no se eliminó ningún dato.",
    );
  if (code === "ICIC_EDITION_DELETE_STATUS_BLOCKED")
    throw new EditionDeletionError(
      "status",
      "Solo se pueden eliminar ediciones en borrador. El historial de otros estados se conserva.",
    );
  if (code === "ICIC_EDITION_DELETE_CONFIRMATION_REQUIRED")
    throw new EditionDeletionError(
      "confirmation",
      "La confirmación del borrado no es válida.",
    );
  throw new EditionDeletionError(
    "database",
    error.code === "PGRST202"
      ? "La función de eliminación de ediciones no está disponible. Revisa las migraciones de DEV."
      : "No se pudo comprobar la operación. Revisa el listado antes de volver a intentarlo.",
  );
}

export class SupabaseEditionDeletionRepository
  implements EditionDeletionRepository
{
  constructor(private readonly db: SupabaseClient<Database>) {}

  async review(id: string) {
    const { data, error } = await this.db
      .rpc("icic_edition_deletion_review", { p_edition_id: id })
      .abortSignal(AbortSignal.timeout(15000));
    if (error) fail(error);
    const result = editionDeletionReviewSchema.safeParse(data);
    if (!result.success || result.data.edition.id !== id)
      throw new EditionDeletionError(
        "database",
        "No se pudo verificar la revisión de la edición. El borrado permanece bloqueado.",
      );
    const noRelations = Object.values(result.data.relations).every(
      (value) => value === 0,
    );
    if (
      result.data.can_delete !==
      (result.data.edition.status === "borrador" && noRelations)
    )
      throw new EditionDeletionError(
        "database",
        "Los datos relacionados requieren una nueva revisión.",
      );
    return result.data;
  }

  async remove(id: string, revision: string, confirmation: string) {
    const { data, error } = await this.db
      .rpc("icic_delete_edition", {
        p_edition_id: id,
        p_revision: revision,
        p_confirmation: confirmation,
      })
      .abortSignal(AbortSignal.timeout(15000));
    if (error) fail(error);
    if (data !== id)
      throw new EditionDeletionError(
        "database",
        "No se pudo comprobar el borrado. Revisa el listado.",
      );
    return data;
  }
}
