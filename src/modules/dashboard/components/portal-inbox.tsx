import Link from "next/link";
import { io, revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CALENDAR_TIME_ZONE } from "@/modules/calendar/model";
import { getPrototypeDatabase, requireAdmin } from "@/lib/supabase/server";
import { getPortalInbox } from "../server/repository";

const received = new Intl.DateTimeFormat("es-MX", {
  day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: CALENDAR_TIME_ZONE,
});

async function markContacted(request: string) {
  "use server";
  const db = await getPrototypeDatabase(true);
  const { error } = await db.rpc("icic_mark_contacted", { p_request: request, actor: await requireAdmin() });
  if (error) redirect("/admin/dashboard?aviso=error");
  revalidatePath("/admin/dashboard");
}

export function PortalInboxLoading() {
  return <section className="portal-inbox"><p role="status" className="p-5">Consultando solicitudes del portal…</p></section>;
}

/** Va antes que las cifras: es lo primero que se atiende al entrar. */
export async function PortalInbox() {
  let inbox;
  try {
    await io();
    inbox = await getPortalInbox();
  } catch (error) {
    unstable_rethrow(error);
    return <p role="alert" className="notice notice-error">No se pudieron consultar las solicitudes del portal. Recarga la página.</p>;
  }
  const { review, payments, items, contacts } = inbox;
  const fresh = Number(contacts?.[0]?.total ?? 0);
  const pending = review + payments + fresh;
  return (
    <section className="portal-inbox" data-pending={pending > 0 || undefined} aria-labelledby="portal-inbox-title">
      <header>
        <div>
          <h2 id="portal-inbox-title">Solicitudes del portal</h2>
          <p>{pending ? (pending === 1 ? "1 pendiente por atender" : pending + " pendientes por atender") : "Nada pendiente por atender"}</p>
        </div>
        <div className="portal-inbox-actions">
          {review > 0 && <Button asChild variant="outline"><Link href="/admin/solicitudes/portal">Confirmar contactos ({review})</Link></Button>}
          {payments > 0 && <Button asChild variant="outline"><Link href="/admin/pagos?pago=revision">Revisar pagos ({payments})</Link></Button>}
        </div>
      </header>
      {items.length > 0 && (
        <ul>
          {items.map(item => (
            <li key={item.id}>
              <div>
                <Link href={item.href}>{item.name}</Link>
                <span>{item.course ?? "Curso no disponible"}</span>
              </div>
              <span>
                {item.folio ?? "Pidió información"}
                <time dateTime={item.created_at}>{received.format(new Date(item.created_at))}</time>
              </span>
              <strong>{item.task}</strong>
            </li>
          ))}
        </ul>
      )}
      {!contacts && <p role="alert" className="p-5">No se pudieron consultar los clientes nuevos. Recarga la página.</p>}
      {!!contacts?.length && (
        <>
          <h3>Nuevos por contactar{fresh > contacts.length && ", " + contacts.length + " de " + fresh}</h3>
          <ul>
            {contacts.map(item => (
              <li key={item.request_id}>
                <div>
                  <Link href={item.order_id ? "/admin/pagos?orden=" + item.order_id + "#o-" + item.order_id
                    : "/admin/solicitudes/" + item.interest_id}>{item.full_name}</Link>
                  <span>{item.course}, {item.folio ?? "pidió información"}</span>
                </div>
                <span className="wrap-anywhere">
                  {item.phone && <a href={"tel:" + item.phone}>{item.phone}</a>}
                  {item.phone && item.email && <br />}
                  {item.email && <a href={"mailto:" + item.email}>{item.email}</a>}
                  <time dateTime={item.created_at}>{received.format(new Date(item.created_at))}</time>
                </span>
                <form action={markContacted.bind(null, item.request_id)}>
                  <Button type="submit" variant="outline">Marcar atendido<span className="sr-only"> a {item.full_name}</span></Button>
                </form>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
