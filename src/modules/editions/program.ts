import { z } from "zod";
export const priceInput = z
  .object({
    price_type: z.enum(["afiliado", "publico", "estudiante"]),
    base_amount: z
      .string()
      .regex(/^\d{1,10}(\.\d{1,2})?$/, "Escribe un precio válido."),
    tax_amount: z
      .string()
      .regex(/^\d{1,10}(\.\d{1,2})?$/, "Escribe un impuesto válido."),
    tax_mode: z.enum(["fixed", "invoice_optional"]),
    invoice_tax_rate: z
      .string()
      .regex(/^\d{1,3}(\.\d{1,2})?$/)
      .refine((v) => Number(v) <= 100, "La tasa no puede exceder 100%."),
  })
  .superRefine((v, ctx) => {
    if (Number(v.tax_amount) !== 0)
      ctx.addIssue({
        code: "custom",
        path: ["tax_amount"],
        message:
          "Captura el precio final sin impuesto fijo adicional. El IVA por factura se configura únicamente en público general.",
      });
    if (
      v.tax_mode === "invoice_optional" &&
      (v.price_type !== "publico" ||
        Number(v.tax_amount) !== 0 ||
        Number(v.invoice_tax_rate) <= 0)
    )
      ctx.addIssue({
        code: "custom",
        path: ["tax_mode"],
        message:
          "El IVA opcional por factura solo aplica a público general, con impuesto fijo cero y una tasa positiva.",
      });
    if (v.tax_mode === "fixed" && Number(v.invoice_tax_rate) !== 0)
      ctx.addIssue({
        code: "custom",
        path: ["invoice_tax_rate"],
        message: "Una tarifa fija no usa IVA condicional.",
      });
  });
const local = z
  .string()
  .refine(
    (v) =>
      /^20\d{2}-(0[1-9]|1[0-2])-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(v) &&
      !Number.isNaN(Date.parse(v + "Z")) &&
      new Date(v + "Z").toISOString().slice(0, 16) === v,
    "Selecciona fecha y hora válidas.",
  );
export const sessionInput = z.object({
  id: z.uuid(),
  starts_local: local,
  ends_local: local,
});
export function sessionLocal(iso: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
