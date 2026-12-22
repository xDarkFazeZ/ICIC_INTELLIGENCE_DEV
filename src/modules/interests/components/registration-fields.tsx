"use client";

import { useState } from "react";
import { mxn, priceQuote } from "@/modules/editions/pricing";
import type { EditionPrice } from "@/modules/editions/types";
import { priceTypeLabel } from "@/modules/portal/presentation";

export type RegistrationEdition = {
  id: string;
  label: string;
  course_id: string;
  month: string;
  prices: EditionPrice[];
};

const field = "block mt-1 w-full rounded-md border border-border bg-white p-3 text-sm";

export function PriceFields({ prices, initialPrice = "", initialInvoice = "", optional = false }: {
  prices: EditionPrice[]; initialPrice?: string; initialInvoice?: string; optional?: boolean;
}) {
  const [id, setId] = useState(initialPrice);
  const [invoice, setInvoice] = useState(initialInvoice);
  const required = !optional || !!id || !!invoice;
  const affiliate = prices.find(p => p.price_type === "afiliado");
  const special = id === "publico_afiliado";
  const price = special ? affiliate : prices.find(p => p.id === id);
  const quote = price && priceQuote({
    ...price,
    base_amount: String(price.base_amount),
    tax_amount: String(price.tax_amount),
    invoice_tax_rate: String(price.invoice_tax_rate),
  }, invoice === "true");
  return (
    <div className="grid w-full gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Tarifa del alumno{required && " *"}
        <select className={field} required={required} name="price_choice" value={id} onChange={e => setId(e.target.value)}>
          <option value="">Selecciona la tarifa</option>
          {prices.map(p => <option key={p.id} value={p.id}>{priceTypeLabel(p.price_type)} · {mxn(p.base_amount)}</option>)}
          {affiliate && <option value="publico_afiliado">Público general con precio de afiliado · {mxn(affiliate.base_amount)}</option>}
        </select>
        <input type="hidden" name="price_id" value={price?.id ?? ""} />
        <input type="hidden" name="public_discount" value={String(special)} />
      </label>
      <label className="text-sm font-medium">¿Requiere factura?{required && " *"}
        <select className={field} required={required} name="invoice" value={invoice} onChange={e => setInvoice(e.target.value)}>
          <option value="">Selecciona una opción</option>
          <option value="false">No</option>
          <option value="true">Sí</option>
        </select>
      </label>
      {price?.price_type === "afiliado" && <p className="sm:col-span-2 text-sm text-muted">
        {special && "Se conserva la categoría público general. "}El precio de afiliado no agrega IVA al solicitar factura.
      </p>}
      <input type="hidden" name="expected" value={quote && invoice ? quote.total : ""} />
      <p aria-live="polite" className="sm:col-span-2 text-sm">
        {quote && invoice ? <>IVA {mxn(quote.tax)} · <strong>Total {mxn(quote.total)} MXN</strong></> : "Elige tarifa y factura para ver el total."}
      </p>
    </div>
  );
}

export function RegistrationFields({ editions }: { editions: RegistrationEdition[] }) {
  const [id, setId] = useState("");
  const edition = editions.find(e => e.id === id);
  return (
    <div className="space-y-4">
      <h3 className="font-semibold">2. Edición y pago pendiente</h3>
      <input type="hidden" name="registration" value="yes" />
      <input type="hidden" name="course_id" value={edition?.course_id ?? ""} />
      <input type="hidden" name="period_month" value={edition?.month ?? ""} />
      <label className="block text-sm font-medium">Curso y edición *
        <select className={field} required name="edition_id" value={id} onChange={e => setId(e.target.value)}>
          <option value="">Selecciona una edición con tarifa</option>
          {editions.map(e => <option key={e.id} value={e.id}>{e.label}</option>)}
        </select>
      </label>
      {edition && <PriceFields key={edition.id} prices={edition.prices} />}
    </div>
  );
}
