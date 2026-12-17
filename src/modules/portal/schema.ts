import { z } from "zod";
export const portalInterestSchema = z
  .object({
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
  })
  .refine((v) => !!(v.email || v.phone_e164), {
    path: ["email"],
    message: "Indica al menos un correo o teléfono de contacto.",
  });
