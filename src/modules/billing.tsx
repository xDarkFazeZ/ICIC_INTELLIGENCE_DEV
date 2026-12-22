import { PaymentForm } from "./registrations/payment-form";
import { PaymentSummary } from "./registrations/payment-summary";
import Link from "next/link";
import { normalizeSearch } from "./portal/presentation";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getPrototypeDatabase, requireAdmin } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PriceFields } from "./interests/components/registration-fields";
import { mxn } from "./editions/pricing";
import { priceTypeLabel } from "./portal/presentation";

async function register(form: FormData) {
  "use server";
  const db = await getPrototypeDatabase(true);
  const order = String(form.get("order") ?? "");
  const price = {
    price_id: String(form.get("price_id")),
    invoice: form.get("invoice") === "true",
    expected: Number(form.get("expected")),
  };
  if (!form.get("expected") || !["true","false"].includes(String(form.get("invoice"))))
    redirect("/admin/inscripciones?estado=error");
  const { data, error } = await db.rpc("icic_choose_price", {
    o_id: order || null, i_id: String(form.get("interest") ?? "") || null,
    public_discount: form.get("public_discount") === "true", ...price,
  });
  if (error) redirect(order ? "/admin/pagos?estado=error" : "/admin/inscripciones?estado=error");
  revalidatePath("/admin", "layout");
  redirect("/admin/pagos?estado=registrada#o-" + (order || data));
}

async function recordPayment(order: string, balance: number, previous: string, form: FormData): Promise<string> {
  "use server";
  const amount = String(form.get("amount") ?? "");
  const reference = String(form.get("reference") ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0 || Number(amount) > balance)
    return "Verifica el importe recibido y el saldo.";
  if (!reference || reference.length > 120) return "Escribe la referencia o número de recibo.";
  const db = await getPrototypeDatabase(true);
  const { data: remaining, error } = await db.rpc("icic_record_payment", {
    o_id: order, actor: await requireAdmin(), method_in: String(form.get("method")),
    ref_in: reference, amount_in: Number(amount), expected_balance: balance,
  });
  if (error) {
    const errors: Record<string,string> = {
      GROUP_FULL: "El grupo no tiene cupo suficiente. No se registró el pago.",
      GROUP_CLOSED: "El grupo ya no admite inscripciones. No se registró el pago.",
      DUPLICATE_REFERENCE: "Ya existe un pago con esa referencia en esta orden. Comprueba el historial.",
      INVALID_BALANCE: "El saldo cambió o hay un pago en revisión. Actualiza la página antes de continuar.",
    };
    return errors[error.message] ?? "No se pudo verificar el pago. Actualiza el historial antes de reintentarlo.";
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/pagos?estado=" + (remaining === 0 ? "pagada" : "abono") + "&orden=" + order + "#o-" + order);
}

function participants(label: string) {
  return label.replace(/ · preinscrita$/gm, " · Preinscrito").replace(/ · confirmada$/gm, " · Inscrito");
}

const field = "max-w-full rounded-md border border-border bg-white p-2 text-sm";

export async function PreRegister({ interest, edition, order }: { interest?: string; edition: string; order?: string }) {
  const db = await getPrototypeDatabase();
  const { data, error } = await db.from("edition_prices").select("*")
    .eq("edition_id", edition).in("price_type", ["publico","afiliado","estudiante"]);
  if (error) return <p>No se pudieron consultar las tarifas.</p>;
  if (!data.length) return <p>Agrega una tarifa individual a la edición para continuar.</p>;
  return (
    <form action={register} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="interest" value={interest} />
      <input type="hidden" name="order" value={order} />
      <PriceFields prices={data} />
      <Button type="submit">{order ? "Guardar tarifa y factura" : "Crear preinscripción sin pago"}</Button>
    </form>
  );
}

export async function Billing({ searchParams }: Pick<PageProps<"/admin/pagos">, "searchParams">) {
  const params = await searchParams;
  const state = params.estado;
  const query = typeof params.q === "string" ? params.q.trim().slice(0,120) : "";
  const filter = typeof params.pago === "string" ? params.pago : "";
  const rate = typeof params.tarifa === "string" ? params.tarifa : "";
  const db = await getPrototypeDatabase();
  const { data, error } = await db.rpc("icic_registration_list", {});
  const due = (row: {total:number|null;paid:number}) => row.total === null || row.total > row.paid;
  const terms = normalizeSearch(query).split(/\s+/);
  const rows = (data ?? []).filter(row => {
    const text = normalizeSearch([row.participants,row.course,row.edition].join(" "));
    return terms.every(t => text.includes(t)) &&
      (!filter || (filter === "pendiente" ? due(row) : filter === "parcial" ? row.paid > 0 && due(row) : filter === "revision" ? row.reviewing : !due(row))) &&
      (!rate || (row.price_type ?? "sin") === rate);
  }).sort((a,b) => Number(due(b)) - Number(due(a)));
  const paidOrders = rows.filter(row => row.paid > 0).map(row => row.order_id);
  const history = paidOrders.length
    ? await db.rpc("icic_payment_history", { order_ids: paidOrders })
    : { data: [], error: null };
  const entriesByOrder = new Map(history.data?.map(item => [item.order_id, item.entries]));
  const localDate = new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City",
  });
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Pagos</h1>
      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 text-sm">
          <label className="grid min-w-0 flex-auto gap-2">Alumno, folio o curso
            <input name="q" type="search" maxLength={120} defaultValue={query} className={field} placeholder="Buscar por nombre o folio" />
          </label>
          <label className="grid min-w-0 gap-2">Estado del pago
            <select name="pago" defaultValue={filter} className={field}>
              <option value="">Todos</option><option value="pendiente">Sin pagar o con saldo</option>
              <option value="parcial">Con abonos y saldo</option>
              <option value="revision">En revisión</option><option value="cubierto">Sin saldo pendiente</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-2">Tarifa
            <select name="tarifa" defaultValue={rate} className={field}>
              <option value="">Todas</option>
              {["afiliado","publico","estudiante","publico_afiliado"].map(t => <option key={t} value={t}>{priceTypeLabel(t)}</option>)}
              <option value="sin">Por definir</option>
            </select>
          </label>
          <Button type="submit">Buscar</Button>
          <Button asChild variant="ghost"><Link href="/admin/pagos">Limpiar</Link></Button>
        </form>
      </Card>
      {error ? <p role="alert">No se pudieron consultar las órdenes.</p> :
        <p role="status" className="text-sm text-muted">{rows.length === 1 ? "1 orden" : rows.length + " órdenes"} · {rows.filter(due).length} con pago pendiente</p>}
      {state === "error" && <p role="alert">No se pudo completar la operación. Verifica la edición, la tarifa y el saldo antes de volver a intentarlo.</p>}
      {rows.map(row => {
        if (row.total === null) return (
          <Card className="space-y-3 scroll-mt-24 target:ring-2" id={"o-"+row.order_id} key={row.order_id}>
            <h2 className="whitespace-pre-line font-semibold">{participants(row.participants)}</h2>
            <p className="text-sm text-muted">{row.course} · {row.edition}</p>
            <strong>Pago pendiente · Tarifa por definir</strong>
            <details><summary className="cursor-pointer py-2 font-semibold text-primary">Asignar tarifa y factura</summary>
              <PreRegister order={row.order_id} edition={row.edition_id} />
            </details>
          </Card>
        );
        const balance = (Math.round(row.total * 100) - Math.round(row.paid * 100)) / 100;
        const entries = entriesByOrder.get(row.order_id);
        return (
          <Card className="space-y-3 scroll-mt-24 target:ring-2" id={"o-"+row.order_id} key={row.order_id}>
            <h2 className="whitespace-pre-line font-semibold">{participants(row.participants)}</h2>
            <p className="text-sm text-muted">{row.course} · {row.edition}</p>
            {state === "abono" && params.orden === row.order_id && balance > 0 && row.paid > 0 &&
              <p role="status" className="font-medium text-success">Abono registrado. La preinscripción se mantiene hasta liquidar.</p>}
            {state === "pagada" && params.orden === row.order_id && balance === 0 && row.paid > 0 &&
              <p role="status" className="font-medium text-success">Pago validado e inscripción confirmada en este grupo.</p>}
            <Link className="inline-block text-sm font-medium text-primary underline" href={"/admin/ediciones/" + row.edition_id + "#alumnos"}>
              Ver alumnos del grupo
            </Link>
            {row.price_type && <p>{priceTypeLabel(row.price_type)} · {row.requires_invoice === null ? "Factura por definir" : row.requires_invoice ? "Con factura" : "Sin factura"}</p>}
            <PaymentSummary total={row.total} paid={row.paid} />
            {entries?.length ? (
              <details open={params.orden === row.order_id}>
                <summary className="cursor-pointer py-2 font-medium">Historial de pagos ({entries.length})</summary>
                <ol className="divide-y divide-border text-sm">
                  {entries.map(entry => (
                    <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div className="min-w-0 wrap-anywhere">
                        <time dateTime={entry.date}>{localDate.format(new Date(entry.date))}</time>
                        <p className="text-muted">{entry.method === "fecap" ? "FECAP" : entry.method} · {entry.reference || "Sin referencia"}</p>
                      </div>
                      <strong className="tabular-nums">{mxn(entry.amount)}</strong>
                    </li>
                  ))}
                </ol>
              </details>
            ) : row.paid > 0 && <p role="alert">No se pudo consultar el historial. Actualiza la página.</p>}
            {row.reviewing ? <p>Hay un pago pendiente de revisión. Se bloqueó el cobro adicional.</p>
              : balance > 0 && (row.paid === 0 || !!entries?.length) && (
                <PaymentForm key={row.order_id + ":" + balance} balance={balance}
                  recordAction={recordPayment.bind(null, row.order_id, balance)} />
              )}
          </Card>
        );
      })}
    </div>
  );
}
