import { z } from "zod";

const contactShape = {
  customerType: z.enum(["individual", "afiliada", "no_afiliada"]),
  fullName: z
    .string()
    .trim()
    .min(3, "Escribe nombre y apellidos.")
    .max(120, "Usa hasta 120 caracteres."),
  email: z.string().trim().email("Escribe un correo válido.").max(254),
  phone: z
    .string()
    .trim()
    .min(1, "Escribe un teléfono.")
    .refine(
      (value) =>
        /^\+?[\d\s()-]+$/.test(value) &&
        value.replace(/\D/g, "").length >= 10 &&
        value.replace(/\D/g, "").length <= 15,
      "Usa un teléfono de 10 a 15 dígitos.",
    ),
  company: z.string().trim().max(160).default(""),
  location: z.string().trim().max(160).default(""),
  profession: z.string().trim().max(120).default(""),
  employment: z.enum(["independiente", "empleado", "otro", ""]).default(""),
  demoConsent: z.literal("on", {
    error: "Confirma que usarás datos ficticios en esta simulación.",
  }),
};
function validateContact(
  data: {
    customerType: string;
    company: string;
    location: string;
    profession: string;
    employment: string;
  },
  ctx: z.RefinementCtx,
) {
  if (data.customerType !== "individual" && !data.company)
    ctx.addIssue({
      code: "custom",
      path: ["company"],
      message: "Escribe el nombre de la empresa.",
    });
  if (data.customerType === "no_afiliada" && !data.location)
    ctx.addIssue({
      code: "custom",
      path: ["location"],
      message: "Indica la ubicación de la empresa.",
    });
  if (data.customerType === "individual" && !data.profession)
    ctx.addIssue({
      code: "custom",
      path: ["profession"],
      message: "Indica tu profesión u ocupación.",
    });
  if (data.customerType === "individual" && !data.employment)
    ctx.addIssue({
      code: "custom",
      path: ["employment"],
      message: "Selecciona tu condición laboral.",
    });
}
export const demoEnrollmentSchema = z
  .object({
    ...contactShape,
    method: z.enum(["transferencia", "efectivo", "fecap"]),
  })
  .superRefine(validateContact);

export const demoInterestSchema = z
  .object({
    ...contactShape,
    topic: z
      .string()
      .trim()
      .min(3, "Indica el curso o tema que necesitas.")
      .max(160),
    preferredSchedule: z
      .string()
      .trim()
      .min(2, "Indica el horario preferido.")
      .max(160),
    requestType: z
      .enum(["individual", "lugares_empresa", "cerrado_empresa"])
      .default("individual"),
    participants: z.coerce
      .number()
      .int("Usa un número entero.")
      .min(1, "Indica al menos un participante.")
      .max(500, "Usa hasta 500 participantes en la demostración.")
      .default(1),
    level: z.string().trim().max(100).default(""),
    hours: z.string().trim().max(6).default(""),
    trainingLocation: z.string().trim().max(200).default(""),
    documents: z.string().trim().max(500).default(""),
  })
  .superRefine((data, ctx) => {
    validateContact(data, ctx);
    if (
      data.customerType === "individual" &&
      (data.requestType !== "individual" || data.participants !== 1)
    )
      ctx.addIssue({
        code: "custom",
        path: ["participants"],
        message: "Una solicitud individual corresponde a una persona.",
      });
    if (data.customerType !== "individual" && data.requestType === "individual")
      ctx.addIssue({
        code: "custom",
        path: ["requestType"],
        message: "Selecciona el tipo de solicitud empresarial.",
      });
    if (data.requestType === "cerrado_empresa") {
      if (!data.level)
        ctx.addIssue({
          code: "custom",
          path: ["level"],
          message: "Indica el nivel requerido.",
        });
      if (
        !/^\d+$/.test(data.hours) ||
        Number(data.hours) < 1 ||
        Number(data.hours) > 1000
      )
        ctx.addIssue({
          code: "custom",
          path: ["hours"],
          message: "Indica una duración de 1 a 1,000 horas.",
        });
      if (!data.trainingLocation)
        ctx.addIssue({
          code: "custom",
          path: ["trainingLocation"],
          message: "Indica las instalaciones o modalidad requerida.",
        });
      if (!data.documents)
        ctx.addIssue({
          code: "custom",
          path: ["documents"],
          message: "Indica los documentos requeridos o escribe Ninguno.",
        });
    }
  });
export function issueMessages(
  issues: readonly { path: PropertyKey[]; message: string }[],
) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return errors;
}
