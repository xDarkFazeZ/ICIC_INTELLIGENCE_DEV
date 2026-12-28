"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow, redirect } from "next/navigation";
import { z } from "zod";
import { getPrototypeDatabase, getPortalDatabase, requireAdmin } from "@/lib/supabase/server";
import { priceQuote } from "@/modules/editions/pricing";
import {
  portalInterestSchema,
  portalRegistrationSchema,
  registrationErrors,
} from "../schema";
import type { PortalFormState, RegistrationState } from "../types";
import { getPaymentAccount, trackingPath } from "./tracking";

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

export async function submitPortalRegistration(
  _previous: RegistrationState,
  form: FormData,
): Promise<RegistrationState> {
  const values = Object.fromEntries(
    [
      "request_id",
      "edition_id",
      "full_name",
      "email",
      "phone_e164",
      "contact_intent",
      "price_id",
      "expected",
      "invoice",
      "method",
      "billing_name",
      "billing_rfc",
    ].map((k) => [
      k,
      typeof form.get(k) === "string" ? String(form.get(k)) : "",
    ]),
  );
  const invalid = (errors: Record<string, string>) => ({
    message: "Revisa los campos señalados.",
    values,
    errors,
  });
  const parsed = portalRegistrationSchema.safeParse({ ...values, notes: "" });
  if (!parsed.success)
    return invalid(
      Object.fromEntries(
        parsed.error.issues.map((i) => [String(i.path[0]), i.message]),
      ),
    );
  const input = parsed.data;
  const invoice = input.invoice === "true";
  const priceChanged = {
    message: "La tarifa cambió. Recarga la página para ver el total actualizado.",
    values,
  };
  try {
    const db = await getPortalDatabase(true);
    const price = await db
      .from("edition_prices")
      .select("price_type,base_amount,tax_amount,tax_mode,invoice_tax_rate")
      .eq("id", input.price_id)
      .eq("edition_id", input.edition_id)
      .abortSignal(AbortSignal.timeout(15000))
      .maybeSingle();
    if (price.error) throw price.error;
    if (!price.data) return priceChanged;
    const { total } = priceQuote(
      {
        ...price.data,
        base_amount: String(price.data.base_amount),
        tax_amount: String(price.data.tax_amount),
        invoice_tax_rate: String(price.data.invoice_tax_rate),
      },
      invoice,
    );
    if (total !== input.expected) return priceChanged;
    const errors = registrationErrors(input, price.data.price_type, total);
    if (Object.keys(errors).length) return invalid(errors);

    const method = total > 0 ? input.method : null;
    const billed = total === 0 || method === "fecap" || price.data.price_type === "afiliado";
    const { data: folio, error } = await db
      .rpc("icic_capture_portal_registration", {
        p_request_id: input.request_id,
        p_edition_id: input.edition_id,
        p_payload: {
          full_name: input.full_name,
          email: input.email,
          phone_e164: input.phone_e164,
          notes: "",
        },
        p_registration: {
          price_id: input.price_id,
          invoice: total > 0 && invoice,
          expected: total,
          method,
          billing_name: (billed && input.billing_name) || null,
          billing_rfc: (total > 0 && billed && input.billing_rfc) || null,
        },
      })
      .abortSignal(AbortSignal.timeout(15000));
    if (error) {
      if (error.message === "ICIC_PRICE_CHANGED") return priceChanged;
      const messages: Record<string, string> = {
        ICIC_PORTAL_UNAVAILABLE:
          "Este grupo ya no recibe inscripciones. Consulta el catálogo actualizado.",
        ICIC_PORTAL_FULL:
          "Este grupo ya está lleno. Pide información para conocer las próximas fechas.",
        ICIC_REQUEST_CHANGED:
          "Este formulario ya fue enviado con otros datos. Recarga la página para hacer otra inscripción.",
      };
      return {
        message:
          messages[error.message] ??
          "No pudimos comprobar el guardado. Reintenta con el mismo formulario.",
        values,
      };
    }
    // La cuenta se consulta aparte: si falla, el folio ya guardado se muestra igual.
    const account =
      method === "transferencia"
        ? await getPaymentAccount(price.data.price_type).catch(() => null)
        : null;
    revalidatePath("/admin", "layout");
    return {
      receipt: {
        folio,
        name: input.full_name,
        trackingPath: trackingPath(input.request_id),
        total,
        method,
        invoice: total > 0 && invoice,
        account,
      },
    };
  } catch (error) {
    unstable_rethrow(error);
    return {
      message:
        "No pudimos comprobar el guardado. Reintenta con el mismo formulario.",
      values,
    };
  }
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
    // Quien confirma el contacto ya lo atendió. Si falla, solo queda en el aviso del inicio.
    await db.rpc("icic_mark_contacted", { p_request: id.data, actor: await requireAdmin() });
  } catch (error) {
    unstable_rethrow(error);
    return {
      message:
        "No se pudo comprobar el guardado. Reintenta con el mismo formulario.",
    };
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/solicitudes/portal?resultado=resuelto");
}
