import { z } from "zod";
const contactFields = {
  request_id: z.uuid(
    "Recarga el formulario para comenzar una nueva solicitud.",
  ),
  edition_id: z.uuid("Selecciona una actividad del catálogo."),
  full_name: z.string().trim().min(3, "Escribe tu nombre completo.").max(160),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .refine(
      (v) => v === "" || z.email().safeParse(v).success,
      "Escribe un correo válido.",
    ),
  phone_e164: z
    .string()
    .trim()
    .transform((v) => {
      const digits = v.replace(/[\s().-]/g, "");
      return /^\d{10}$/.test(digits) ? "+52" + digits : digits;
    })
    .refine(
      (v) => v === "" || /^\+[1-9]\d{7,14}$/.test(v),
      "Usa 10 dígitos para México o un número con prefijo internacional.",
    ),
  notes: z.string().trim().max(1800, "Escribe hasta 1800 caracteres."),
  contact_intent: z.literal("on", {
    error: "Confirma que deseas que te contacten sobre esta solicitud.",
  }),
};
const hasContact = (v: { email: string; phone_e164: string }) =>
  !!(v.email || v.phone_e164);
const contactRequired = {
  path: ["email"],
  message: "Indica al menos un correo o teléfono de contacto.",
};
export const portalInterestSchema = z
  .object(contactFields)
  .refine(hasContact, contactRequired);

export const paymentMethods = ["transferencia", "efectivo", "fecap"] as const;
// Tipo de tarifa y total los determina el servidor; aquí solo se valida lo que escribe el cliente.
export const portalRegistrationSchema = z
  .object({
    ...contactFields,
    price_id: z.uuid("Elige la tarifa que te corresponde."),
    expected: z.coerce.number().min(0),
    invoice: z.enum(["true", "false"], { error: "Indica si necesitas factura." }),
    method: z.enum(["", ...paymentMethods], { error: "Elige cómo quieres pagar." }),
    billing_name: z.string().trim().max(160, "Escribe hasta 160 caracteres."),
    billing_rfc: z
      .string()
      .transform((v) => v.replace(/[\s-]/g, "").toUpperCase())
      .refine(
        (v) => v === "" || /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(v),
        "Revisa el RFC: 12 caracteres para empresa o 13 para persona física.",
      ),
  })
  .refine(hasContact, contactRequired);

/** Lo que falta según la tarifa y el total reales. Vacío si la preinscripción está completa. */
export function registrationErrors(
  value: { email: string; phone_e164: string; method: string; billing_name: string; billing_rfc: string },
  priceType: string,
  total: number,
) {
  const errors: Record<string, string> = {};
  // Las actividades sin costo solo piden nombre, celular, correo y, si aplica, empresa.
  if (total === 0) {
    if (!value.phone_e164) errors.phone_e164 = "Escribe tu teléfono celular.";
    if (!value.email) errors.email = "Escribe tu correo electrónico.";
    if (value.billing_name && value.billing_name.length < 3)
      errors.billing_name = "Escribe el nombre completo de la empresa.";
  }
  const fecap = total > 0 && value.method === "fecap";
  if (total > 0 && !value.method) errors.method = "Elige cómo quieres pagar.";
  if ((fecap || priceType === "afiliado") && value.billing_name.length < 3)
    errors.billing_name = fecap
      ? "Escribe la razón social o el nombre de la persona física."
      : "Escribe el nombre de la empresa afiliada.";
  if (fecap && !value.billing_rfc)
    errors.billing_rfc = "Escribe el RFC para consultar el saldo FECAP.";
  return errors;
}
