"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow, redirect } from "next/navigation";
import { z } from "zod";
import { getPrototypeDatabase, getPortalDatabase } from "@/lib/supabase/server";
import { portalInterestSchema } from "../schema";
import type { PortalFormState } from "../types";

export async function submitPortalInterest(
  _previous: PortalFormState,
  form: FormData,
): Promise<PortalFormState> {
  const values = Object.fromEntries(
    [
      "request_id",
      "edition_id",
      "full_name",
      "email",
      "phone_e164",
      "notes",
      "contact_intent",
    ].map((k) => [
      k,
      typeof form.get(k) === "string" ? String(form.get(k)) : "",
    ]),
  );
  const parsed = portalInterestSchema.safeParse(values);
  if (!parsed.success)
    return {
      message: "Revisa los campos señalados.",
      values,
      errors: Object.fromEntries(
        parsed.error.issues.map((i) => [String(i.path[0]), i.message]),
      ),
    };
  try {
    const db = await getPortalDatabase(true);
    const { request_id, edition_id, full_name, email, phone_e164, notes } =
      parsed.data;
    const { error } = await db
      .rpc("icic_capture_portal_interest", {
        p_request_id: request_id,
        p_edition_id: edition_id,
        p_payload: { full_name, email, phone_e164, notes },
      })
      .abortSignal(AbortSignal.timeout(15000));
    if (error)
      return {
        message:
          error.message === "ICIC_PORTAL_UNAVAILABLE"
            ? "Esta actividad ya no recibe solicitudes. Consulta el catálogo actualizado."
            : error.message === "ICIC_REQUEST_CHANGED"
              ? "Este formulario ya fue enviado con otros datos. Abre una nueva solicitud desde el catálogo."
              : "No pudimos comprobar el guardado. Reintenta con el mismo formulario.",
        values,
      };
  } catch (error) {
    unstable_rethrow(error);
    return {
      message:
        "No pudimos comprobar el guardado. Reintenta con el mismo formulario.",
      values,
    };
  }
  for (const path of [
    "/admin/solicitudes",
    "/admin/solicitudes/portal",
    "/admin/cursos",
    "/admin/ediciones",
    "/admin/dashboard",
  ])
    revalidatePath(path);
  // Identical response for new and existing contacts. No matches, person or interest IDs leave the server.
  return { accepted: true };
}

export async function resolvePortalInterest(
  _previous: PortalFormState,
  form: FormData,
): Promise<PortalFormState> {
  const id = z.uuid().safeParse(form.get("request_id"));
  const selection = String(form.get("person_id") ?? "");
  if (
    !id.success ||
    (selection !== "new" && !z.uuid().safeParse(selection).success)
  )
    return {
      message:
        "Selecciona a la persona correcta o confirma que es otra persona.",
    };
  try {
    const db = await getPrototypeDatabase(true);
    const { error } = await db
      .rpc("icic_finish_portal_interest", {
        p_request_id: id.data,
        ...(selection === "new"
          ? { p_shared: true }
          : { p_person_id: selection }),
      })
      .abortSignal(AbortSignal.timeout(15000));
    if (error)
      return {
        message:
          "No se pudo resolver la solicitud. Recarga y revisa si la actividad sigue disponible.",
      };
  } catch (error) {
    unstable_rethrow(error);
    return {
      message:
        "No se pudo comprobar el guardado. Reintenta con el mismo formulario.",
    };
  }
  for (const p of [
    "/admin/solicitudes",
    "/admin/solicitudes/portal",
    "/admin/cursos",
    "/admin/ediciones",
    "/admin/dashboard",
  ])
    revalidatePath(p);
  redirect("/admin/solicitudes/portal?resultado=resuelto");
}
