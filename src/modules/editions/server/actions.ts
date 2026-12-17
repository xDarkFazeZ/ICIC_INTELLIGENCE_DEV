"use server";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { EditionError, EditionService } from "../service";
import type { EditionFormState } from "../types";
import { getEditionRepository } from "./context";
export async function saveEditionAction(
  _previous: EditionFormState,
  form: FormData,
): Promise<EditionFormState> {
  let id;
  try {
    const names = [
      "course_id",
      "label",
      "period_month",
      "origin",
      "status",
      "start_date",
      "end_date",
      "modality",
      "location",
      "syllabus",
      "min_participants",
      "capacity",
      "notes",
      "public_base",
      "public_tax",
      "activity_type",
      "facilitator_name",
      "facilitator_role",
      "facilitator_status",
      "syllabus_delivery",
    ];
    const values = Object.fromEntries(names.map((n) => [n, form.get(n) ?? ""]));
    const program = {
      ...values,
      location_confirmed: form.get("location_confirmed") === "on",
      prices: JSON.parse(String(form.get("prices") ?? "[]")),
      sessions: JSON.parse(String(form.get("sessions") ?? "[]")),
    };
    id = await new EditionService(await getEditionRepository(true)).save(
      form.get("id"),
      Number(form.get("revision")),
      program,
    );
  } catch (error) {
    unstable_rethrow(error);
    return error instanceof EditionError
      ? { message: error.message, fieldErrors: error.fieldErrors }
      : error instanceof PrototypeAccessError
        ? { message: error.message }
        : {
            message:
              "No se pudo comprobar el guardado. Reintenta con el mismo formulario.",
          };
  }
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
  redirect("/admin/ediciones/" + id + "?resultado=guardado");
}
