import type { Summary } from "./types";

type PaymentRow = Pick<Summary, "status" | "grouped" | "quoted_total" | "paid">;

export function paymentState(row: PaymentRow) {
  if (row.status === "interesada") return "sin_orden";
  if (row.grouped) return "grupal";
  if (row.quoted_total === null) return "pendiente";
  if (row.quoted_total === 0) return "sin_costo";
  if (row.quoted_total <= (row.paid ?? 0)) return "cubierto";
  return (row.paid ?? 0) > 0 ? "parcial" : "pendiente";
}

/** Lo que falta por pagar. En una orden grupal el saldo es de la orden, no de la persona. */
export const balanceOf = (row: PaymentRow) =>
  row.quoted_total === null || row.grouped
    ? null
    : (Math.round(row.quoted_total * 100) - Math.round((row.paid ?? 0) * 100)) / 100;
