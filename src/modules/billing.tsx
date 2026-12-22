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

async function settle(form: FormData) {
  "use server";
  const db = await getPrototypeDatabase(true);
  const o_id = String(form.get("order"));
  const { error } = await db.rpc("icic_settle", {
    o_id, actor: await requireAdmin(), method_in: String(form.get("method")),
    ref_in: String(form.get("reference") ?? ""), expected: Number(form.get("amount")),
  });
  if (error) {
    const reason = error.message === "GROUP_FULL" ? "sin-cupo" :
      error.message === "GROUP_CLOSED" ? "cerrado" :
      error.message === "INVALID_BALANCE" ? "saldo" : "error";
    redirect("/admin/pagos?estado=" + reason + "#o-" + encodeURIComponent(o_id));
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/pagos?estado=pagada&orden=" + o_id + "#o-" + o_id);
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
      (!filter || (filter === "pendiente" ? due(row) : filter === "revision" ? row.reviewing : !due(row))) &&
      (!rate || (row.price_type ?? "sin") === rate);
  }).sort((a,b) => Number(due(b)) - Number(due(a)));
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
      {state === "sin-cupo" && <p role="alert">No hay cupo suficiente en el grupo. No se registró el pago. Revisa los lugares disponibles antes de volver a intentarlo.</p>}
      {state === "cerrado" && <p role="alert">Este grupo ya no admite inscripciones. No se registró el pago.</p>}
      {state === "saldo" && <p role="alert">La orden cambió o el importe no coincide con el saldo. Comprueba los pagos registrados antes de volver a intentarlo.</p>}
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
        const balance = Math.round((row.total - row.paid)*100)/100;
        return (
          <Card className="space-y-3 scroll-mt-24 target:ring-2" id={"o-"+row.order_id} key={row.order_id}>
            <h2 className="whitespace-pre-line font-semibold">{participants(row.participants)}</h2>
            <p className="text-sm text-muted">{row.course} · {row.edition}</p>
            {state === "pagada" && params.orden === row.order_id && balance === 0 && row.paid > 0 &&
              <p role="status" className="font-medium text-success">Pago validado e inscripción confirmada en este grupo.</p>}
            <Link className="inline-block text-sm font-medium text-primary underline" href={"/admin/ediciones/" + row.edition_id + "#alumnos"}>
              Ver alumnos del grupo
            </Link>
            {row.price_type && <p>{priceTypeLabel(row.price_type)} · {row.requires_invoice === null ? "Factura por definir" : row.requires_invoice ? "Con factura" : "Sin factura"}</p>}
            <p>Total {mxn(row.total)} · Validado {mxn(row.paid)}</p>
            <strong>{balance > 0 ? "Pago pendiente " + mxn(balance) : balance < 0 ? "Saldo a favor " + mxn(-balance) : row.total ? "Pagado" : "Sin costo"}</strong>
            {row.reviewing ? <p>Hay un pago pendiente de revisión. Se bloqueó el cobro adicional.</p>
              : balance > 0 && (
                <details>
                  <summary className="cursor-pointer font-semibold underline">Registrar pago recibido</summary>
                  <p className="mt-2 text-sm text-muted">Al validar el saldo completo, todos los preinscritos de esta orden pasarán a inscritos en este grupo.</p>
                  <form action={settle} className="mt-3 flex flex-wrap items-center gap-3">
                    <input type="hidden" name="order" value={row.order_id}/>
                    <select className={field} name="method" aria-label="Método de pago" required defaultValue="">
                      <option value="">Método de pago</option>
                      <option value="transferencia">Transferencia</option>
                      <option value="efectivo">Efectivo</option>
                      <option value="fecap">FECAP</option>
                    </select>
                    <label>Referencia o recibo <input className={field} name="reference" maxLength={120} required /></label>
                    <label>Importe recibido <input className={field} name="amount" type="number" step="0.01" min={balance} max={balance} required /></label>
                    <Button type="submit">Validar pago e inscribir · {mxn(balance)}</Button>
                  </form>
                </details>
              )}
          </Card>
        );
      })}
    </div>
  );
}
