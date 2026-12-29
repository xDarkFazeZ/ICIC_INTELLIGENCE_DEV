import { PaymentForm } from "./registrations/payment-form";
import { ReviewPaymentForm } from "./registrations/review-payment-form";
import { CopyButton } from "./portal/components/copy-button";
import { documentLabel } from "./portal/documents";
import { trackingPath } from "./portal/server/tracking";
import { PaymentSummary } from "./registrations/payment-summary";
import Link from "next/link";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { OrderDetails } from "./registrations/order-details";
import { normalizeSearch } from "./portal/presentation";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getPrototypeDatabase, requireAdmin } from "@/lib/supabase/server";
import { Iniciales } from "@/components/icic/iniciales";
import { Estado } from "@/components/icic/estado";
import { PageHeading } from "@/components/ui/page-heading";
import { Button } from "@/components/ui/button";
import { PriceFields } from "./interests/components/registration-fields";
import { isFree, mxn } from "./editions/pricing";
import { methodLabel, priceTypeLabel } from "./portal/presentation";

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

async function reviewPayment(order: string, payment: string, balance: number, approve: boolean, previous: string, form: FormData): Promise<string> {
  "use server";
  const amount = String(form.get("amount") ?? "");
  const reference = String(form.get("reference") ?? "").trim();
  const reason = String(form.get("reason") ?? "").trim();
  if (approve && (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0 || Number(amount) > balance))
    return "Verifica el importe recibido y el saldo.";
  if (approve && (!reference || reference.length > 120)) return "Escribe la referencia o número de recibo.";
  if (!approve && (!reason || reason.length > 300)) return "Escribe el motivo en hasta 300 caracteres.";
  const db = await getPrototypeDatabase(true);
  const { data: remaining, error } = await db.rpc("icic_review_payment", {
    p_payment: payment, actor: await requireAdmin(), approve,
    ref_in: approve ? reference : null, amount_in: approve ? Number(amount) : null,
    expected_balance: approve ? balance : null, reason: approve ? null : reason,
  });
  if (error) {
    const errors: Record<string,string> = {
      GROUP_FULL: "El grupo no tiene cupo suficiente. El pago sigue en revisión.",
      GROUP_CLOSED: "El grupo ya no admite inscripciones. El pago sigue en revisión.",
      DUPLICATE_REFERENCE: "Ya existe un pago con esa referencia en esta orden. Comprueba el historial.",
      INVALID_BALANCE: "El saldo cambió. Actualiza la página antes de continuar.",
      ALREADY_REVIEWED: "Este pago ya se revisó. Actualiza la página.",
    };
    return errors[error.message] ?? "No se pudo comprobar la revisión. Actualiza la página antes de reintentar.";
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/pagos?estado=" + (!approve ? "rechazado" : remaining === 0 ? "pagada" : "abono") + "&orden=" + order + "#o-" + order);
}

async function verifyRate(form: FormData) {
  "use server";
  const order = String(form.get("order") ?? "");
  const db = await getPrototypeDatabase(true);
  const { data, error } = await db.from("registration_orders")
    .update({ rate_verified_at: new Date().toISOString() })
    .eq("id", order).is("rate_verified_at", null).select("id");
  if (error || !data.length) redirect("/admin/pagos?estado=error");
  revalidatePath("/admin/pagos");
  redirect("/admin/pagos?estado=tarifa&orden=" + order + "#o-" + order);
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
      <Button type="submit">{isFree(data) ? "Registrar sin costo" : order ? "Guardar tarifa y factura" : "Crear preinscripción sin pago"}</Button>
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
  const [{ data, error }, portal, files, open] = await Promise.all([
    db.rpc("icic_registration_list", {}),
    // Lo que el cliente eligió en el portal. Si falla, las órdenes se muestran igual.
    db.from("registration_orders")
      .select("id,requested_method,billing_name,billing_rfc,rate_verified_at")
      .eq("source", "portal")
      .order("created_at", { ascending: false }).limit(1000),
    db.from("portal_documents").select("id,order_id,payment_id,kind,file_name,uploaded_at")
      .not("order_id", "is", null).order("uploaded_at", { ascending: false }).limit(1000),
    db.from("payments").select("id,order_id,method").in("status", ["pendiente","por_validar"]).limit(1000),
  ]);
  const openPayments = new Map(open.data?.map(item => [item.order_id, item]));
  const requests = new Map(portal.data?.map(item => [item.id, item]));
  const due = (row: {total:number|null;paid:number}) => row.total === null || row.total > row.paid;
  const terms = normalizeSearch(query).split(/\s+/);
  const rows = (data ?? []).filter(row => {
    const text = normalizeSearch([row.participants,row.course,row.edition].join(" "));
    return terms.every(t => text.includes(t)) &&
      (!filter || (filter === "pendiente" ? due(row) : filter === "parcial" ? row.paid > 0 && due(row) : filter === "revision" ? row.reviewing : !due(row))) &&
      (!rate || (row.price_type ?? "sin") === rate);
  }).sort((a,b) => Number(due(b)) - Number(due(a)));
  const paidOrders = rows.filter(row => row.paid > 0).map(row => row.order_id);
  const [history, approvals, staff] = paidOrders.length
    ? await Promise.all([
        db.rpc("icic_payment_history", { order_ids: paidOrders }),
        db.from("payments").select("id,validated_by").eq("status", "validado").in("order_id", paidOrders),
        db.from("staff_profiles").select("id,full_name"),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const approver = new Map(approvals.data?.map(item => [item.id, staff.data?.find(p => p.id === item.validated_by)?.full_name]));
  const entriesByOrder = new Map(history.data?.map(item => [item.order_id, item.entries]));
  // El resumen cuenta todas las órdenes; no cambia con la búsqueda.
  const all = data ?? [];
  const cents = (pick: (row: (typeof all)[number]) => number) => all.reduce((sum, row) => sum + Math.round(pick(row) * 100), 0) / 100;
  const owed = cents(row => Math.max(0, (row.total ?? 0) - row.paid));
  const covered = cents(row => row.paid);
  const byState = ([
    ["pendiente", "Por cobrar", all.filter(row => due(row)).length],
    ["parcial", "Con abonos", all.filter(row => row.paid > 0 && due(row)).length],
    ["revision", "En revisión", all.filter(row => row.reviewing).length],
    ["cubierto", "Pagadas", all.filter(row => !due(row)).length],
  ] as const);
  const unpriced = all.filter(row => row.total === null).length;
  const listHref = (pago: string) => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (rate) next.set("tarifa", rate);
    if (pago) next.set("pago", pago);
    return "/admin/pagos" + (next.size ? "?" + next : "");
  };
  const localDate = new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City",
  });
  return (
    <>
      <PageHeading title="Pagos" />
      {error && <p role="alert" className="notice notice-error">No se pudieron consultar las órdenes. Vuelve a intentarlo.</p>}
      {state === "error" && <p role="alert" className="notice notice-error">No se pudo completar la operación. Verifica la edición, la tarifa y el saldo antes de volver a intentarlo.</p>}
      <div className="detail-columns is-reversed">
      {!error && <aside className="stack" aria-label="Resumen de pagos">
        <section className="panel">
          <h2>Resumen</h2>
          <dl className="quick-stats">
            <div><dt>Falta por cobrar</dt><dd className="text-primary">{mxn(owed)}</dd></div>
            <div><dt>Pagado, incluye FECAP</dt><dd>{mxn(covered)}</dd></div>
            <div><dt>Órdenes</dt><dd>{all.length}</dd></div>
          </dl>
          {unpriced > 0 && <p className="mt-4 text-[13px] text-muted-foreground">
            {unpriced === 1 ? "1 orden todavía no tiene tarifa y no suma." : unpriced + " órdenes todavía no tienen tarifa y no suman."}</p>}
        </section>
        <section className="panel max-lg:hidden">
          <h2>Por estado</h2>
          <ul className="meter-list">
            {byState.map(([key, label, count]) => (
              <li key={key}>
                <Link href={listHref(key)}><span>{label}</span><strong>{count}</strong></Link>
                <div className="meter" aria-hidden="true"><span style={{ width: (all.length ? count * 100 / all.length : 0) + "%" }} /></div>
              </li>
            ))}
          </ul>
        </section>
      </aside>}
      <section className="collection-surface" aria-label="Órdenes de pago">
      <div className="list-bar">
        <h2 className="sr-only">Órdenes</h2>
        <nav aria-label="Estado del pago" className="view-tabs">
          {([["", "Todos"], ["pendiente", "Por cobrar"], ["parcial", "Con abonos"], ["revision", "En revisión"], ["cubierto", "Pagados"]] as const).map(([key, label]) => (
            <Link key={key} href={listHref(key)} aria-current={filter === key ? "page" : undefined}>
              {label}{filter === key && !error && <span>{rows.length}</span>}
            </Link>
          ))}
        </nav>
      </div>
        <div className="collection-toolbar">
          <form key={query + rate} method="get" aria-label="Buscar y filtrar órdenes">
            <input type="hidden" name="pago" value={filter} />
            <label className="search-box">
              <Search aria-hidden="true" />
              <input name="q" type="search" maxLength={120} defaultValue={query}
                aria-label="Buscar alumno, folio o curso" placeholder="Alumno, folio o curso" />
            </label>
            <Button type="submit" variant="outline">Buscar</Button>
            <details className="filters" open={!!rate}>
              <summary><SlidersHorizontal aria-hidden="true" />Tarifa</summary>
              <div className="filter-fields">
                <div><label htmlFor="payment-rate">Tarifa</label>
                  <select id="payment-rate" name="tarifa" defaultValue={rate} className={field}>
                    <option value="">Todas</option>
                    {["afiliado","publico","estudiante","publico_afiliado"].map(t => <option key={t} value={t}>{priceTypeLabel(t)}</option>)}
                    <option value="sin">Por definir</option>
                  </select>
                </div>
                <Button type="submit">Aplicar</Button>
              </div>
            </details>
          </form>
          {(query || rate) && <Link className="text-link mt-3 inline-block" href="/admin/pagos">Quitar filtros</Link>}
        </div>
      {!error && !rows.length && (
        <div className="empty-state">
          <h2>{data?.length ? "Ninguna orden coincide" : "Todavía no hay órdenes de pago"}</h2>
          <p>{data?.length ? "Revisa la búsqueda o quita los filtros." : "Aparecen aquí al crear una preinscripción."}</p>
        </div>
      )}
      <div className="empty:hidden">
      {rows.map(row => {
        const id = "o-" + row.order_id;
        const current = params.orden === row.order_id;
        const who = (
          <div className="person-cell">
            <Iniciales nombre={row.participants} className="max-md:hidden" />
            <div>
              <h3 className="font-semibold"><Participants label={row.participants} /></h3>
              <p className="text-[13px] text-muted-foreground">{row.course}, {row.edition}</p>
            </div>
          </div>
        );
        if (row.total === null) return (
          <OrderDetails id={id} key={row.order_id}>
            <summary>
              {who}
              <span className="order-amount text-muted-foreground">Sin tarifa</span>
              <ChevronDown aria-hidden="true" />
            </summary>
            <div className="px-5 pt-4 pb-6">
              <p className="mb-4 text-muted-foreground">Asigna la tarifa para poder cobrar.</p>
              <PreRegister order={row.order_id} edition={row.edition_id} />
            </div>
          </OrderDetails>
        );
        const balance = (Math.round(row.total * 100) - Math.round(row.paid * 100)) / 100;
        const entries = entriesByOrder.get(row.order_id);
        const request = requests.get(row.order_id);
        const documents = files.data?.filter(item => item.order_id === row.order_id) ?? [];
        const openPayment = openPayments.get(row.order_id);
        return (
          <OrderDetails id={id} key={row.order_id} open={current || undefined}>
            <summary>
              {who}
              <span className="order-amount">
                {balance > 0
                  ? <><strong>{mxn(balance)}</strong><span className="text-muted-foreground">{row.paid > 0 ? "por liquidar" : "por cobrar"}</span></>
                  : <Estado dominio="pago" valor={row.total ? "cubierto" : "sin_costo"} />}
                {row.reviewing && <span className="block"><Estado dominio="pago" valor="revision" /></span>}
              </span>
              <ChevronDown aria-hidden="true" />
            </summary>
            {state === "abono" && current && balance > 0 && row.paid > 0 &&
              <p role="status" className="notice notice-success mx-5 mb-4">Abono registrado. La preinscripción se mantiene hasta liquidar.</p>}
            {state === "rechazado" && current &&
              <p role="status" className="notice notice-success mx-5 mb-4">Archivo rechazado. El cliente verá el motivo en su seguimiento.</p>}
            {state === "tarifa" && current &&
              <p role="status" className="notice notice-success mx-5 mb-4">Tarifa confirmada.</p>}
            {state === "pagada" && current && balance === 0 && row.paid > 0 &&
              <p role="status" className="notice notice-success mx-5 mb-4">Pago validado e inscripción confirmada en este grupo.</p>}
            <div className="order-body">
              <div className="space-y-5">
                <PaymentSummary total={row.total} paid={row.paid} />
                {row.price_type && <p className="text-muted-foreground">{priceTypeLabel(row.price_type)}, {row.requires_invoice === null ? "factura por definir" : row.requires_invoice ? "con factura" : "sin factura"}</p>}
                {(request?.requested_method || request?.billing_name) && <div className="text-muted-foreground">
                  {request.requested_method && <p>Eligió pagar con {methodLabel(request.requested_method)}</p>}
                  {request.billing_name && <p className="wrap-anywhere">{request.billing_name}{request.billing_rfc && ", RFC " + request.billing_rfc}</p>}
                </div>}
                {request && !request.rate_verified_at && ["afiliado","estudiante"].includes(row.price_type ?? "") && (
                  <form action={verifyRate} className="space-y-2">
                    <input type="hidden" name="order" value={row.order_id} />
                    <p>La tarifa de {priceTypeLabel(row.price_type!).toLowerCase()} la indicó el cliente y falta verificarla.</p>
                    <Button type="submit" variant="outline">Confirmar tarifa</Button>
                  </form>
                )}
                {documents.length > 0 && (
                  <div>
                    <h3 className="font-semibold">Archivos del cliente</h3>
                    <ul className="divide-y divide-border">
                      {documents.map(item => (
                        <li key={item.id} className="py-2">
                          <a className="text-link" href={"/admin/pagos/documento/" + item.id} target="_blank" rel="noreferrer">{documentLabel[item.kind]}</a>
                          <span className="block text-[13px] text-muted-foreground wrap-anywhere">
                            {item.file_name}, {localDate.format(new Date(item.uploaded_at))}{item.payment_id && item.payment_id === openPayment?.id && ", por revisar"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {!row.participants.includes("\n") && <CopyButton value={trackingPath(row.order_id)} label="Copiar enlace de seguimiento" />}
                <Link className="text-link block w-fit" href={"/admin/ediciones/" + row.edition_id + "#alumnos"}>
                  Ver alumnos del grupo
                </Link>
                {entries?.length ? (
                  <details open={current}>
                    <summary className="w-fit cursor-pointer py-2">Historial de pagos ({entries.length})</summary>
                    <ol className="divide-y divide-border">
                      {entries.map(entry => (
                        <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <div className="min-w-0 wrap-anywhere">
                            <time dateTime={entry.date}>{localDate.format(new Date(entry.date))}</time>
                            <p className="text-muted-foreground first-letter:uppercase">{entry.method === "fecap" ? "FECAP" : entry.method}, {entry.reference || "sin referencia"}</p>
                            {approver.get(entry.id) && <p className="text-[13px] text-muted-foreground">Aprobó {approver.get(entry.id)}</p>}
                          </div>
                          <strong className="font-semibold tabular-nums">{mxn(entry.amount)}</strong>
                        </li>
                      ))}
                    </ol>
                  </details>
                ) : row.paid > 0 && <p role="alert" className="text-destructive">No se pudo consultar el historial. Actualiza la página.</p>}
              </div>
              {row.reviewing ? openPayment
                ? <ReviewPaymentForm key={openPayment.id} balance={balance} method={openPayment.method}
                    approveAction={reviewPayment.bind(null, row.order_id, openPayment.id, balance, true)}
                    rejectAction={reviewPayment.bind(null, row.order_id, openPayment.id, balance, false)} />
                : <p className="order-form">Hay un pago por revisar y no se pudo consultar. Actualiza la página.</p>
                : balance > 0 && (row.paid === 0 || !!entries?.length) && (
                  <PaymentForm key={row.order_id + ":" + balance} balance={balance}
                    requestedMethod={request?.requested_method ?? ""}
                    recordAction={recordPayment.bind(null, row.order_id, balance)} />
                )}
            </div>
          </OrderDetails>
        );
      })}
      </div>
      </section>
      </div>
    </>
  );
}
