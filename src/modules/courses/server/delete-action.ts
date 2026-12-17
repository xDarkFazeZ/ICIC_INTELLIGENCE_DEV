"use server";
import { redirect, unstable_rethrow } from "next/navigation";
import { getCourseDeletionService } from "./deletion-context";
import { CourseDeletionError, type CourseDeletionState } from "../deletion";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { revalidateCourseViews } from "./revalidate-views";

export async function deleteCourseAction(
  id: string,
  revision: string,
  _previous: CourseDeletionState,
  form: FormData,
): Promise<CourseDeletionState> {
  try {
    await (
      await getCourseDeletionService(true)
    ).remove({
      id,
      revision,
      confirmation: form.get("confirmation"),
      acknowledged: form.get("acknowledged") === "on",
    });
  } catch (error) {
    unstable_rethrow(error);
    return {
      message:
        error instanceof CourseDeletionError ||
        error instanceof PrototypeAccessError
          ? error.message
          : "No se pudo comprobar el borrado. Revisa el catálogo antes de reintentar.",
    };
  }
  revalidateCourseViews();
  redirect("/admin/cursos?resultado=eliminado");
}
