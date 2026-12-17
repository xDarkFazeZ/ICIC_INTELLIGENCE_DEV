import type { PriceInput } from "./types";
// Importes en centavos: no se acumulan errores de coma flotante al cotizar.
export function priceQuote(
  price: Pick<
    PriceInput,
    "base_amount" | "tax_amount" | "tax_mode" | "invoice_tax_rate"
  >,
  requiresInvoice: boolean,
) {
  const cents = (value: string) => {
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(value))
      throw new Error("Importe inválido");
    const [whole, decimal = ""] = value.split(".");
    return Number(whole) * 100 + Number(decimal.padEnd(2, "0"));
  };
  const base = cents(price.base_amount),
    rate = cents(price.invoice_tax_rate);
  if (rate > 10000) throw new Error("Tasa inválida");
  const tax =
    price.tax_mode === "invoice_optional"
      ? requiresInvoice
        ? Number((BigInt(base) * BigInt(rate) + BigInt(5000)) / BigInt(10000))
        : 0
      : cents(price.tax_amount);
  return { base: base / 100, tax: tax / 100, total: (base + tax) / 100 };
}
export const mxn = (value: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
    value,
  );
