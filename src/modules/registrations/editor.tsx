"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { EditionPrice } from "@/modules/editions/types";
import { PaymentSummary } from "./payment-summary";
import { isFree } from "@/modules/editions/pricing";
import { priceTypeLabel } from "@/modules/portal/presentation";
import { PriceFields } from "@/modules/interests/components/registration-fields";
import { saveRegistration } from "./actions";
import type { DirectoryRow } from "./types";
import { localDate } from "@/modules/portal/format";

const field = "ui-input mt-1 block w-full px-3 py-2 text-sm font-normal";

export function Editor({ row, company, acceptedAt, prices, suffix }: { row: DirectoryRow; company?: string | null; acceptedAt?: string | null; prices: EditionPrice[]; suffix: string }) {
  const [error,action,pending] = useActionState(saveRegistration.bind(null,row.id,suffix),"");
  // Un cobro previo sí se puede corregir, aunque la edición ahora sea gratuita.
  const free = !row.quoted_total && isFree(prices);
  const [editPrice,setEditPrice] = useState(row.quoted_total === null && !free);
  const [values,setValues] = useState({
    name: row.full_name, email: row.email ?? "", phone: row.phone_e164 ?? "",
    profession: row.profession ?? "", employment: row.employment ?? "",
    affiliated: row.cmic_affiliated?.toString() ?? "",
  });
  function props(name: keyof typeof values) {
    return { className: field, name, value: values[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setValues({...values,[name]:e.target.value}) };
  }
  return (
    <form action={action} className="stack max-w-[72rem]">
      <input type="hidden" name="revision" value={row.revision} />
      <input type="hidden" name="person_revision" value={row.person_revision} />
      <Card className="space-y-4">
        <div>
          <h2 className="section-title">Datos del alumno</h2>
          <p className="text-sm text-muted-foreground">El contacto y la afiliación cambian en todos los cursos de esta persona.</p>
        </div>
        <div className="grid gap-4 text-sm font-medium sm:grid-cols-2 lg:grid-cols-3">
          <label>Nombre completo<input {...props("name")} required minLength={3} maxLength={160} /></label>
          <label>Teléfono<input {...props("phone")} type="tel" /></label>
          <label>Correo electrónico<input {...props("email")} type="email" maxLength={254} /></label>
          <label>Profesión<input {...props("profession")} maxLength={120} /></label>
          <label>Ocupación<select {...props("employment")}>
            <option value="">Sin especificar</option><option value="independiente">Independiente</option>
            <option value="empleado">Empleado</option><option value="otro">Otro</option>
          </select></label>
          <label>Afiliación CMIC<select {...props("affiliated")}>
            <option value="">Por definir</option><option value="true">Afiliado</option><option value="false">No afiliado</option>
          </select></label>
        </div>
      </Card>
      <Card className="space-y-4">
        <div>
          <h2 className="section-title">{row.course}</h2>
          <p className="text-sm text-muted-foreground">{row.edition || row.period_month?.slice(0,7) || "Sin edición asignada"}{row.folio && ", folio "+row.folio}</p>
          {company && <p className="text-sm wrap-anywhere">Empresa o razón social: {company}</p>}
          {acceptedAt && <p className="text-sm">Aceptó que ICIC lo contacte sobre este curso: <time dateTime={acceptedAt}>{localDate(acceptedAt)}</time></p>}
        </div>
        {row.status==="interesada" ? <>
          <p>Para asignar tarifa y factura, selecciona una edición y crea la preinscripción.</p>
          <Link className="text-link" href={"/admin/solicitudes/"+row.interest_id}>Ver interés y preinscribir</Link>
        </> : <>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {row.quoted_total === null && !free && <strong>Pago pendiente, tarifa por definir</strong>}
            {row.grouped && <strong>Pago por orden grupal</strong>}
            {free && <span>Sin costo</span>}
            {!free && row.price_type && <span>{priceTypeLabel(row.price_type)}</span>}
            {!free && !editPrice && <span>{row.requires_invoice === null ? "Factura por definir" : row.requires_invoice ? "Con factura" : "Sin factura"}</span>}
            <Link className="text-link" href={"/admin/pagos#o-"+row.order_id}>Ver orden de pago</Link>
          </div>
          {!free && !row.grouped && row.quoted_total !== null && <PaymentSummary total={row.quoted_total} paid={row.paid ?? 0} />}
          {free ? null : row.can_quote && prices.length ? <>
            {row.quoted_total !== null && <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={editPrice} onChange={e=>setEditPrice(e.target.checked)} />
              Cambiar tarifa o factura con los precios vigentes
            </label>}
            {editPrice && <PriceFields optional={row.quoted_total === null} prices={prices} initialPrice={row.price_type === "publico_afiliado" ? row.price_type : row.edition_price_id ?? ""} initialInvoice={row.requires_invoice?.toString() ?? ""} />}
          </> : <p className="text-sm text-muted-foreground">{row.can_quote ? "La edición no tiene tarifas individuales disponibles." : "La tarifa y la factura solo se editan en preinscripciones individuales sin movimientos de pago."}</p>}
        </>}
      </Card>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</Button>
        <Button asChild variant="outline"><Link href={"/admin/inscripciones"+suffix}>Cancelar</Link></Button>
      </div>
    </form>
  );
}
