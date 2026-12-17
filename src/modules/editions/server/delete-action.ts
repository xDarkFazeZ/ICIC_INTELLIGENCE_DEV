"use server";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import {
  EditionDeletionError,
  type EditionDeletionState,
} from "../deletion";
import { getEditionDeletionService } from "./deletion-context";

export async function deleteEditionAction(
  id: string,
  revision: string,
  _previous: EditionDeletionState,
  form: FormData,
): Promise<EditionDeletionState> {
  try {
    await (
      await getEditionDeletionService(true)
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
        error instanceof EditionDeletionError ||
        error instanceof PrototypeAccessError
          ? error.message
          : "No se pudo comprobar el borrado. Revisa las ediciones antes de reintentar.",
    };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/ediciones");
  revalidatePath("/admin/ediciones/" + id);
  for (const path of [
    "/",
    "/cursos",
    "/calendario",
    "/solicitudes",
    "/admin/dashboard",
  ])
    revalidatePath(path);
  revalidatePath("/cursos/[slug]", "page");
  redirect("/admin/ediciones?resultado=eliminada");
}
