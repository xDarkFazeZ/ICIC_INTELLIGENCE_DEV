"use server";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { InterestError, InterestService } from "../service";
import type { PersonHints } from "../person-search";
import type { InterestFormState, Person } from "../types";
import { getInterestRepository } from "./context";

function actionError(error: unknown): InterestFormState {
  unstable_rethrow(error);
  if (error instanceof InterestError)
    return {
      message: error.message,
      fieldErrors: error.fieldErrors,
      matches: error.matches,
    };
  if (error instanceof PrototypeAccessError) return { message: error.message };
  return {
    message:
      "No se pudo comprobar el guardado. Reintenta con el mismo formulario.",
  };
}
// Un fallo o una sesión vencida no debe interrumpir la captura: solo no hay sugerencias.
export async function suggestPeopleAction(hints: PersonHints): Promise<Person[]> {
  try {
    const text = (value: unknown) => (typeof value === "string" ? value : "");
    return await (await getInterestRepository(true)).suggestPeople({
      name: text(hints?.name),
      email: text(hints?.email),
      phone: text(hints?.phone),
    });
  } catch {
    return [];
  }
}
export async function captureInterestAction(
  _state: InterestFormState,
  form: FormData,
): Promise<InterestFormState> {
  let result;
  let groupMissed = false;
  try {
    const fields = [
      "person_id",
      "period_month",
      "full_name",
      "email",
      "phone_e164",
      "profession",
      "employment",
      "course_id",
      "requested_topic",
      "preferred_schedule",
      "preferred_level",
      "source",
      "notes",
    ];
    const input = {
      ...Object.fromEntries(fields.map((k) => [k, form.get(k) ?? ""])),
      allow_shared_contact: form.get("allow_shared_contact") === "on",
    };
    const registration = form.get("registration") === "yes";
    if (registration && (!form.get("price_id") || !form.get("edition_id") ||
        !form.get("expected") || !["true","false"].includes(String(form.get("invoice")))))
      return { message: "Selecciona la edición, la tarifa y si el alumno requiere factura." };
    result = await new InterestService(
      await getInterestRepository(true, registration ? {
        edition_id: String(form.get("edition_id")),
        price_id: String(form.get("price_id")),
        public_discount: form.get("public_discount") === "true",
        invoice: form.get("invoice") === "true",
        expected: Number(form.get("expected")),
      } : undefined),
    ).capture(form.get("request_id"), input);
    const edition = form.get("edition_id");
    if (!registration && edition && form.get("course_id")) {
      // El interés ya quedó guardado; si el grupo no se puede vincular, se avisa en su ficha.
      try {
        await new InterestService(await getInterestRepository(true)).setPeriod(
          result.interest_id,
          form.get("period_month"),
          edition,
        );
      } catch (error) {
        unstable_rethrow(error);
        groupMissed = true;
      }
    }
  } catch (error) {
    return actionError(error);
  }
  if (result.order_id) {
    revalidatePath("/admin", "layout");
    redirect("/admin/inscripciones?estado=" + (Number(form.get("expected")) === 0 ? "sin_costo" : "registrada") + "#o-" + result.order_id);
  }
  revalidatePath("/admin/solicitudes");
  revalidatePath("/admin/cursos");
  revalidatePath("/admin/ediciones");
  redirect(
    "/admin/solicitudes/" +
      result.interest_id +
      "?resultado=" +
      (groupMissed ? "sin_grupo" : result.reused ? "consulta" : "creado"),
  );
}
export async function linkInterestAction(
  _state: InterestFormState,
  form: FormData,
): Promise<InterestFormState> {
  const id = form.get("interest_id");
  try {
    await new InterestService(await getInterestRepository(true)).link(
      id,
      form.get("course_id"),
    );
  } catch (error) {
    return actionError(error);
  }
  revalidatePath("/admin/solicitudes");
  revalidatePath("/admin/solicitudes/" + id);
  redirect("/admin/solicitudes/" + id + "?resultado=vinculado");
}
export async function setInterestPeriodAction(
  _previous: InterestFormState,
  form: FormData,
): Promise<InterestFormState> {
  const id = form.get("interest_id");
  try {
    await new InterestService(await getInterestRepository(true)).setPeriod(
      id,
      form.get("period_month") ?? "",
      form.get("edition_id") ?? "",
    );
  } catch (error) {
    return actionError(error);
  }
  revalidatePath("/admin/solicitudes");
  revalidatePath("/admin/solicitudes/" + id);
  revalidatePath("/admin/cursos");
  revalidatePath("/admin/ediciones");
  redirect("/admin/solicitudes/" + id + "?resultado=periodo");
}
