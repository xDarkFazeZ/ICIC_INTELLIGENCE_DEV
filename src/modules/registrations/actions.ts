"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { normalizePhone } from "@/modules/interests/service";

export async function saveRegistration(id: string, suffix: string, previous: string, form: FormData) {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const phone = normalizePhone(value("phone"));
  const email = value("email");
  if (value("name").length < 3) return "El nombre debe tener al menos tres caracteres.";
  if (email && !z.email().safeParse(email).success) return "Revisa el correo electrónico.";
  if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) return "Escribe 10 dígitos de México o incluye el prefijo internacional.";
  const quoting = !!value("price_id") || !!value("invoice");
  if (quoting && (!value("expected") || !value("price_id") || !["true","false"].includes(value("invoice"))))
    return "Selecciona una tarifa e indica si requiere factura.";
  const db = await getPrototypeDatabase(true);
  const { error } = await db.rpc("icic_edit_registration", {
    record_id: id,
    changes: {
      name: value("name"), email, phone, profession: value("profession"), employment: value("employment"),
      affiliated: value("affiliated") || null, revision: value("revision"), person_revision: value("person_revision"),
      public_discount: value("public_discount") === "true",
      price_id: value("price_id") || null, invoice: value("invoice") || null,
      expected: quoting ? Number(value("expected")) : null,
    },
  });
  if (error) {
    const errors: Record<string,string> = {
      CONTACT_IN_USE: "Otra persona tiene ese correo o teléfono. Revisa los datos de contacto.",
      INVALID_CONTACT: "Conserva al menos un correo o teléfono válido y revisa el nombre.",
      STALE_RECORD: "La ficha cambió en otra sesión. Recarga antes de editar.",
      PRICE_CHANGED: "La tarifa cambió. Recarga para ver el importe actualizado.",
      QUOTE_LOCKED: "La orden ya no permite cambiar la tarifa. Revisa los pagos registrados.",
    };
    return errors[error.message] ?? "No se pudieron guardar los cambios. Revisa los datos e inténtalo de nuevo.";
  }
  revalidatePath("/admin","layout");
  redirect("/admin/inscripciones" + suffix + (suffix ? "&" : "?") + "estado=guardada");
}
