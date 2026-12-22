"use client";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { mxn, priceQuote } from "../pricing";
import type { PriceInput, SessionInput } from "../types";
import { SessionGenerator } from "./session-generator";
export const priceTypes = [
  ["afiliado", "Afiliado"],
  ["publico", "Público general"],
  ["estudiante", "Estudiante"],
] as const;
export function ProgramEditor({
  prices,
  onPrices,
  sessions,
  onSessions,
  errors,
  period,
  startDate,
  endDate,
  onGenerated,
}: {
  prices: PriceInput[];
  onPrices: (v: PriceInput[]) => void;
  sessions: SessionInput[];
  onSessions: (v: SessionInput[]) => void;
  errors?: Record<string, string>;
  period: string;
  startDate: string;
  endDate: string;
  onGenerated: (v: SessionInput[]) => void;
}) {
  const setPrice = (index: number, key: keyof PriceInput, value: string) =>
    onPrices(prices.map((p, i) => (i === index ? { ...p, [key]: value } : p)));
  const setSession = (index: number, key: keyof SessionInput, value: string) =>
    onSessions(
      sessions.map((s, i) => (i === index ? { ...s, [key]: value } : s)),
    );
  return (
    <>
      <input
        type="hidden"
        name="prices"
        value={JSON.stringify(
          prices.filter((p) => p.base_amount.trim() !== ""),
        )}
      />
      <input type="hidden" name="sessions" value={JSON.stringify(sessions)} />
      <input
        type="hidden"
        name="public_base"
        value={
          prices.find((p) => p.price_type === "publico")?.base_amount ?? ""
        }
      />
      <input
        type="hidden"
        name="public_tax"
        value={prices.find((p) => p.price_type === "publico")?.tax_amount ?? ""}
      />
      <fieldset
        id="edition-prices"
        tabIndex={-1}
        aria-invalid={!!errors?.prices}
        className="record-section min-w-0 space-y-4 md:col-span-2"
      >
        <legend className="font-semibold">Tarifas por participante</legend>
        <p className="text-xs leading-6 text-muted-foreground">
          Importes en MXN. Vacío significa por definir y 0 significa gratuito.
          El IVA por factura se calcula únicamente para la tarifa pública que
          tenga esa opción seleccionada.
        </p>
        {prices.map((p, index) => {
          let quote: ReturnType<typeof priceQuote> | null = null;
          try {
            if (p.base_amount) quote = priceQuote(p, true);
          } catch {
            quote = null;
          }
          return (
            <div
              key={p.price_type}
              className="space-y-3 border-t border-border pt-4"
            >
              <h3 className="text-sm font-semibold">
                {priceTypes.find(([key]) => key === p.price_type)?.[1]}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor={"price-" + p.price_type} className="text-sm">
                    Precio base <span className="sr-only">({priceTypes.find(([key]) => key === p.price_type)?.[1]})</span>
                  </label>
                  <Input
                    id={"price-" + p.price_type}
                    inputMode="decimal"
                    value={p.base_amount}
                    maxLength={13}
                    onChange={(e) =>
                      setPrice(index, "base_amount", e.target.value)
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor={"fixed-tax-" + p.price_type}
                    className="text-sm"
                  >
                    Impuesto fijo <span className="sr-only">({priceTypes.find(([key]) => key === p.price_type)?.[1]})</span>
                  </label>
                  <Input
                    id={"fixed-tax-" + p.price_type}
                    inputMode="decimal"
                    value={p.tax_amount}
                    maxLength={13}
                    disabled
                    onChange={(e) =>
                      setPrice(index, "tax_amount", e.target.value)
                    }
                  />
                </div>
                {p.price_type === "publico" && (
                  <>
                    <div className="space-y-2">
                      <label htmlFor="public-tax-mode" className="text-sm">
                        Regla de impuesto público
                      </label>
                      <Select
                        id="public-tax-mode"
                        value={p.tax_mode}
                        onValueChange={(nextValue) =>
                          onPrices(
                            prices.map((current, i) =>
                              i === index
                                ? {
                                    ...current,
                                    tax_mode: nextValue as PriceInput["tax_mode"],
                                    tax_amount: "0",
                                    invoice_tax_rate:
                                      nextValue === "invoice_optional"
                                        ? "16"
                                        : "0",
                                  }
                                : current,
                            ),
                          )
                        }
                      >
                        <option value="fixed">Importe fijo</option>
                        <option value="invoice_optional">
                          IVA solo si solicita factura
                        </option>
                      </Select>
                    </div>
                    {p.tax_mode === "invoice_optional" && (
                      <div className="space-y-2">
                        <label
                          htmlFor="public-invoice-rate"
                          className="text-sm"
                        >
                          IVA por factura (%)
                        </label>
                        <Input
                          id="public-invoice-rate"
                          inputMode="decimal"
                          value={p.invoice_tax_rate}
                          maxLength={6}
                          onChange={(e) =>
                            setPrice(index, "invoice_tax_rate", e.target.value)
                          }
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {quote
                  ? p.tax_mode === "invoice_optional"
                    ? `Sin factura: ${mxn(Number(p.base_amount))}. Con factura: ${mxn(quote.total)} (IVA ${mxn(quote.tax)}).`
                    : `Precio final: ${mxn(quote.total)}.`
                  : p.base_amount
                    ? "Revisa los importes para calcular la tarifa."
                    : "Precio por definir."}
              </p>
            </div>
          );
        })}
        {errors?.prices && (
          <p role="alert" className="text-sm text-destructive">
            {errors.prices}
          </p>
        )}
      </fieldset>
      <fieldset
        id="edition-sessions"
        tabIndex={-1}
        aria-invalid={!!errors?.sessions}
        className="record-section min-w-0 space-y-4 md:col-span-2"
      >
        <legend className="font-semibold">Sesiones y horarios</legend>
        <p className="text-xs leading-6 text-muted-foreground">
          Genera varias sesiones con el mismo horario o captura cada una
          individualmente. Las fechas y horas se muestran en horario de
          Aguascalientes.
        </p>
        <SessionGenerator
          key={period}
          period={period}
          startDate={startDate}
          endDate={endDate}
          sessions={sessions}
          onGenerated={onGenerated}
        />
        {sessions.map((s, index) => (
          <div
            key={s.id}
            className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2"
          >
            <div className="space-y-2">
              <label htmlFor={"session-start-" + s.id} className="text-sm">
                Inicio sesión {index + 1}
              </label>
              <Input
                id={"session-start-" + s.id}
                type="datetime-local"
                value={s.starts_local}
                onValueChange={(nextValue) =>
                  setSession(index, "starts_local", nextValue)
                }
              />
            </div>
            <div className="space-y-2">
              <label htmlFor={"session-end-" + s.id} className="text-sm">
                Fin sesión {index + 1}
              </label>
              <Input
                id={"session-end-" + s.id}
                type="datetime-local"
                value={s.ends_local}
                onValueChange={(nextValue) =>
                  setSession(index, "ends_local", nextValue)
                }
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              className="is-danger w-fit"
              onClick={() => onSessions(sessions.filter((_, i) => i !== index))}
              aria-label={"Quitar sesión " + (index + 1)}
            >
              Quitar sesión {index + 1}
            </Button>
          </div>
        ))}
        {!sessions.length && (
          <p className="text-sm text-muted-foreground">Sin sesiones capturadas.</p>
        )}
        <Button
          type="button"
          variant="outline"
          disabled={sessions.length >= 100}
          onClick={() =>
            onSessions([
              ...sessions,
              { id: crypto.randomUUID(), starts_local: "", ends_local: "" },
            ])
          }
        >
          Añadir sesión
        </Button>
        {errors?.sessions && (
          <p role="alert" className="text-sm text-destructive">
            {errors.sessions}
          </p>
        )}
      </fieldset>
    </>
  );
}
