import { z } from "zod";
import { isMonth } from "../../lib/period";
import type { EditionPayload } from "./types";
import { priceInput, sessionInput } from "./program";
export class EditionError extends Error {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "EditionError";
  }
}
const date = z
  .string()
  .refine(
    (v) =>
      !v ||
      (/^20\d{2}-\d{2}-\d{2}$/.test(v) &&
        !Number.isNaN(Date.parse(v)) &&
        new Date(v).toISOString().slice(0, 10) === v),
    "Escribe una fecha válida.",
  );
const money = z
  .string()
  .trim()
  .refine(
    (v) => !v || /^\d{1,10}(\.\d{1,2})?$/.test(v),
    "Escribe un importe positivo con hasta dos decimales.",
  );
export const editionInput = z
  .object({
    course_id: z.uuid(),
    label: z
      .string()
      .trim()
      .min(3, "Escribe un nombre para identificar el grupo.")
      .max(120),
    period_month: z
      .string()
      .refine(isMonth, "Selecciona el mes de la edición."),
    origin: z.enum(["institucional", "demanda"]),
    status: z.enum(["borrador", "finalizada", "cancelada"]),
    start_date: date,
    end_date: date,
    modality: z.enum(["", "presencial", "virtual", "hibrida"]),
    location: z.string().trim().max(300),
    syllabus: z.string().trim().max(12000),
    notes: z.string().trim().max(2000),
    min_participants: z.coerce.number().int().min(1).max(10000),
    capacity: z.preprocess(
      (v) => (v === "" || v === null ? null : v),
      z.coerce.number().int().min(1).max(10000).nullable(),
    ),
    activity_type: z.enum(["curso", "charla"]).default("curso"),
    facilitator_name: z.string().trim().max(160).default(""),
    facilitator_role: z.enum(["instructor", "ponentes"]).default("instructor"),
    facilitator_status: z
      .enum(["pendiente", "propuesto", "confirmado"])
      .default("pendiente"),
    location_confirmed: z.boolean().default(false),
    syllabus_delivery: z
      .enum(["pendiente", "incluido", "individual"])
      .default("pendiente"),
    prices: z.array(priceInput).max(3).optional(),
    sessions: z.array(sessionInput).max(100).default([]),
    public_base: money,
    public_tax: money,
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (v.start_date && v.start_date.slice(0, 7) !== v.period_month)
      issue(
        "start_date",
        "La fecha de inicio debe pertenecer al mes de la edición.",
      );
    if (v.end_date && (!v.start_date || v.end_date < v.start_date))
      issue("end_date", "La fecha final debe ser igual o posterior al inicio.");
    if (v.capacity !== null && v.capacity < v.min_participants)
      issue("capacity", "El cupo debe ser igual o mayor al mínimo.");
    if (v.capacity === null && !["borrador", "cancelada"].includes(v.status))
      issue("capacity", "Define el cupo para una edición finalizada.");
    if (v.facilitator_status !== "pendiente" && !v.facilitator_name)
      issue("facilitator_name", "Escribe el nombre del instructor o ponente.");
    if (v.location_confirmed && !v.location)
      issue("location", "Escribe la ubicación que estás confirmando.");
    if (v.syllabus_delivery === "incluido" && !v.syllabus)
      issue("syllabus", "Incluye el temario o selecciona envío individual.");
    if (
      v.prices &&
      new Set(v.prices.map((p) => p.price_type)).size !== v.prices.length
    )
      issue("prices", "Cada tarifa debe aparecer una sola vez.");
    const sessions = [...v.sessions].sort((a, b) =>
      a.starts_local.localeCompare(b.starts_local),
    );
    if (new Set(sessions.map((s) => s.id)).size !== sessions.length)
      issue("sessions", "Cada sesión debe tener su propia identidad.");
    sessions.forEach((s, index) => {
      if (
        !v.start_date ||
        !v.end_date ||
        s.starts_local.slice(0, 10) < v.start_date ||
        s.ends_local.slice(0, 10) > v.end_date ||
        s.ends_local <= s.starts_local
      )
        issue(
          "sessions",
          "Revisa que las sesiones estén dentro de las fechas de la edición y terminen después de iniciar.",
        );
      if (index && sessions[index - 1].ends_local > s.starts_local)
        issue("sessions", "Las sesiones de una edición no pueden traslaparse.");
    });
    if (v.status === "finalizada" && (!v.start_date || !v.end_date))
      issue(
        "end_date",
        "Una edición histórica finalizada requiere fechas de inicio y fin.",
      );
    if (!v.public_base && Number(v.public_tax))
      issue("public_base", "Indica el precio base antes del impuesto.");
  });
export interface EditionWriter {
  save(id: string, revision: number, payload: EditionPayload): Promise<string>;
}
export class EditionService {
  constructor(private readonly repository: EditionWriter) {}
  async save(id: unknown, revision: unknown, input: unknown) {
    if (
      !z.uuid().safeParse(id).success ||
      !Number.isInteger(revision) ||
      Number(revision) < 0
    )
      throw new EditionError(
        "Recarga el formulario para abrir una versión válida.",
      );
    const parsed = editionInput.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const i of parsed.error.issues)
        errors[String(i.path[0])] ??= i.message;
      throw new EditionError("Revisa los campos señalados.", errors);
    }
    const data = parsed.data;
    const prices =
      data.prices ??
      (data.public_base
        ? [
            {
              price_type: "publico" as const,
              base_amount: data.public_base,
              tax_amount: data.public_tax || "0",
              tax_mode: "fixed" as const,
              invoice_tax_rate: "0",
            },
          ]
        : []);
    const publicPrice = prices.find((p) => p.price_type === "publico");
    return this.repository.save(id as string, revision as number, {
      ...data,
      prices,
      public_base: publicPrice?.base_amount ?? "",
      public_tax: publicPrice?.tax_amount ?? "",
      period_month: data.period_month + "-01",
    });
  }
}
