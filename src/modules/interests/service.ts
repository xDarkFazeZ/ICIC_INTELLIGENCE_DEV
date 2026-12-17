import { z } from "zod";
import type { CapturePayload, CaptureResult, Person } from "./types";
import { isMonth } from "../../lib/period";

export class InterestError extends Error {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>,
    public matches?: Person[],
  ) {
    super(message);
    this.name = "InterestError";
  }
}
export function normalizePhone(value: string) {
  const compact = value.trim().replace(/[\s().-]/g, "");
  return /^\d{10}$/.test(compact) ? "+52" + compact : compact;
}
const uuidOrEmpty = z.union([z.uuid(), z.literal("")]);
const schema = z
  .object({
    period_month: z
      .string()
      .default("")
      .refine((v) => !v || isMonth(v), "Selecciona un mes válido."),
    person_id: uuidOrEmpty,
    full_name: z.string().trim().max(160),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254)
      .refine(
        (v) => !v || z.email().safeParse(v).success,
        "Escribe un correo válido.",
      ),
    phone_e164: z
      .string()
      .transform(normalizePhone)
      .refine(
        (v) => !v || /^\+[1-9]\d{7,14}$/.test(v),
        "Usa 10 dígitos de México o el formato internacional +país y número.",
      ),
    profession: z.string().trim().max(160),
    employment: z.enum(["", "independiente", "empleado", "otro"]),
    allow_shared_contact: z.boolean(),
    course_id: uuidOrEmpty,
    requested_topic: z.string().trim().max(180),
    preferred_schedule: z.string().trim().max(300),
    preferred_level: z.string().trim().max(100),
    source: z.enum(["presencial", "telefono", "whatsapp", "otro"]),
    notes: z.string().trim().max(2000),
  })
  .superRefine((v, ctx) => {
    if (!v.person_id && v.full_name.length < 3)
      ctx.addIssue({
        code: "custom",
        path: ["full_name"],
        message: "Escribe el nombre de la persona (mínimo 3 caracteres).",
      });
    if (!v.person_id && !v.email && !v.phone_e164)
      ctx.addIssue({
        code: "custom",
        path: ["phone_e164"],
        message: "Registra al menos un teléfono o correo para dar seguimiento.",
      });
    if (!v.course_id && v.requested_topic.length < 3)
      ctx.addIssue({
        code: "custom",
        path: ["requested_topic"],
        message: "Escribe el tema solicitado (mínimo 3 caracteres).",
      });
  });
export interface InterestWriter {
  capture(requestId: string, payload: CapturePayload): Promise<CaptureResult>;
  link(interestId: string, courseId: string): Promise<void>;
  setPeriod(
    interestId: string,
    period: string,
    editionId: string,
  ): Promise<void>;
}
export class InterestService {
  constructor(private readonly repository: InterestWriter) {}
  async capture(requestId: unknown, input: unknown) {
    if (!z.uuid().safeParse(requestId).success)
      throw new InterestError(
        "Recarga el formulario para iniciar una nueva captura.",
      );
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues)
        errors[String(issue.path[0])] ??= issue.message;
      throw new InterestError("Revisa los campos señalados.", errors);
    }
    // La identidad existente se elige explícitamente; nunca se deduce del contacto.
    const payload = parsed.data;
    payload.period_month = payload.period_month
      ? payload.period_month + "-01"
      : "";
    if (payload.person_id) {
      payload.full_name = "";
      payload.email = "";
      payload.phone_e164 = "";
      payload.profession = "";
      payload.employment = "";
      payload.allow_shared_contact = false;
    }
    return this.repository.capture(requestId as string, payload);
  }
  async link(interestId: unknown, courseId: unknown) {
    if (
      !z.uuid().safeParse(interestId).success ||
      !z.uuid().safeParse(courseId).success
    )
      throw new InterestError("Selecciona un curso del catálogo.");
    return this.repository.link(interestId as string, courseId as string);
  }
  async setPeriod(id: unknown, period: unknown, editionId: unknown) {
    if (
      !z.uuid().safeParse(id).success ||
      typeof period !== "string" ||
      (period && !isMonth(period)) ||
      typeof editionId !== "string" ||
      (editionId && !z.uuid().safeParse(editionId).success) ||
      (editionId && !period)
    )
      throw new InterestError("Selecciona un periodo y una edición válidos.");
    return this.repository.setPeriod(id as string, period, editionId);
  }
}
