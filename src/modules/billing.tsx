import { PaymentForm } from "./registrations/payment-form";
import { PaymentSummary } from "./registrations/payment-summary";
import Link from "next/link";
import { normalizeSearch } from "./portal/presentation";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getPrototypeDatabase, requireAdmin } from "@/lib/supabase/server";
import { Estado } from "@/components/icic/estado";
import { PageHeading } from "@/components/ui/page-heading";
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

function Participants({ label }: { label: string }) {
  return label.split("\n").map(line => {
    const [name, ...rest] = line.split(" · ");
    const detail = rest.join(", ").replace(/preinscrita$/, "preinscrito").replace(/confirmada$/, "inscrito");
    return <span key={line} className="block">{name}
      {detail && <span className="block text-[13px] font-normal text-muted-foreground">{detail}</span>}</span>;
  });
}

const field = "ui-input block w-full px-3 py-2 text-sm";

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
    <>
      <PageHeading title="Pagos" description={error ? undefined : (rows.length === 1 ? "1 orden, " : rows.length + " órdenes, ") + rows.filter(due).length + " con pago pendiente"} />
      <div className="collection-toolbar">
        <form method="get" aria-label="Buscar y filtrar órdenes">
          <div className="space-y-2"><label htmlFor="payment-search">Buscar</label>
            <input id="payment-search" name="q" type="search" maxLength={120} defaultValue={query} className={field} placeholder="Alumno, folio o curso" />
          </div>
          <div className="space-y-2"><label htmlFor="payment-state">Estado del pago</label>
            <select id="payment-state" name="pago" defaultValue={filter} className={field}>
              <option value="">Todos</option><option value="pendiente">Sin pagar o con saldo</option>
              <option value="parcial">Con abonos y saldo</option>
              <option value="revision">En revisión</option><option value="cubierto">Sin saldo pendiente</option>
            </select>
          </div>
          <div className="space-y-2"><label htmlFor="payment-rate">Tarifa</label>
            <select id="payment-rate" name="tarifa" defaultValue={rate} className={field}>
              <option value="">Todas</option>
              {["afiliado","publico","estudiante","publico_afiliado"].map(t => <option key={t} value={t}>{priceTypeLabel(t)}</option>)}
              <option value="sin">Por definir</option>
            </select>
          </div>
          <Button type="submit" variant="outline">Buscar</Button>
          {(query || filter || rate) && <Button asChild variant="ghost"><Link href="/admin/pagos">Quitar filtros</Link></Button>}
        </form>
      </div>
      {error && <p role="alert" className="notice notice-error">No se pudieron consultar las órdenes. Vuelve a intentarlo.</p>}
      {state === "error" && <p role="alert" className="notice notice-error">No se pudo completar la operación. Verifica la edición, la tarifa y el saldo antes de volver a intentarlo.</p>}
      {!error && !rows.length && (
        <div className="empty-state">
          <h2>{data?.length ? "Ninguna orden coincide" : "Todavía no hay órdenes de pago"}</h2>
          <p>{data?.length ? "Revisa la búsqueda o quita los filtros." : "Aparecen aquí al crear una preinscripción."}</p>
        </div>
      )}
      <div className="divide-y divide-border border-y border-border empty:hidden">
      {rows.map(row => {
        if (row.total === null) return (
          <article className="payment-order" id={"o-"+row.order_id} key={row.order_id}>
            <div className="space-y-1">
              <h2 className="font-semibold"><Participants label={row.participants} /></h2>
              <p className="text-muted-foreground">{row.course}, {row.edition}</p>
              <p>Falta definir la tarifa para poder cobrar.</p>
            </div>
            <Estado dominio="pago" valor="pendiente" />
            <details className="payment-actions"><summary className="ui-button ui-button-default ui-button-secondary inline-flex cursor-pointer items-center px-3.5 font-medium">Asignar tarifa y factura</summary>
              <div className="mt-4 max-w-2xl"><PreRegister order={row.order_id} edition={row.edition_id} /></div>
            </details>
          </article>
        );
        const balance = (Math.round(row.total * 100) - Math.round(row.paid * 100)) / 100;
        const entries = entriesByOrder.get(row.order_id);
        return (
          <article className="payment-order" id={"o-"+row.order_id} key={row.order_id}>
            <div className="space-y-1">
            <h2 className="font-semibold"><Participants label={row.participants} /></h2>
            <p className="text-muted-foreground">{row.course}, {row.edition}</p>
            {state === "abono" && params.orden === row.order_id && balance > 0 && row.paid > 0 &&
              <p role="status" className="font-medium text-success">Abono registrado. La preinscripción se mantiene hasta liquidar.</p>}
            {state === "pagada" && params.orden === row.order_id && balance === 0 && row.paid > 0 &&
              <p role="status" className="font-medium text-success">Pago validado e inscripción confirmada en este grupo.</p>}
            {row.price_type && <p>{priceTypeLabel(row.price_type)}, {row.requires_invoice === null ? "factura por definir" : row.requires_invoice ? "con factura" : "sin factura"}</p>}
            <Link className="text-link inline-block" href={"/admin/ediciones/" + row.edition_id + "#alumnos"}>
              Ver alumnos del grupo
            </Link>
            </div>
            <PaymentSummary total={row.total} paid={row.paid} />
            <div className="payment-actions space-y-2">
            {entries?.length ? (
              <details open={params.orden === row.order_id}>
                <summary className="w-fit cursor-pointer py-2">Historial de pagos ({entries.length})</summary>
                <ol className="divide-y divide-border text-sm">
                  {entries.map(entry => (
                    <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div className="min-w-0 wrap-anywhere">
                        <time dateTime={entry.date}>{localDate.format(new Date(entry.date))}</time>
                        <p className="text-muted-foreground first-letter:uppercase">{entry.method === "fecap" ? "FECAP" : entry.method}, {entry.reference || "sin referencia"}</p>
                      </div>
                      <strong className="tabular-nums">{mxn(entry.amount)}</strong>
                    </li>
                  ))}
                </ol>
              </details>
            ) : row.paid > 0 && <p role="alert" className="text-destructive">No se pudo consultar el historial. Actualiza la página.</p>}
            {row.reviewing ? <p className="flex flex-wrap items-center gap-2"><Estado dominio="pago" valor="revision" className="mx-0" /><span>Hay un pago por revisar. No se pueden registrar más cobros mientras tanto.</span></p>
              : balance > 0 && (row.paid === 0 || !!entries?.length) && (
                <PaymentForm key={row.order_id + ":" + balance} balance={balance}
                  recordAction={recordPayment.bind(null, row.order_id, balance)} />
              )}
            </div>
          </article>
        );
      })}
      </div>
    </>
  );
}
