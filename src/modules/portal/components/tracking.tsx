import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Button } from "@/components/ui/button";
import { mxn } from "@/modules/editions/pricing";
import { getPaymentAccount, getTrackedCourse, getTracking, trackingId } from "../server/tracking";
import { DocumentUpload } from "./document-upload";
import { TrackedCourse } from "./tracked-course";
import { FecapLetter, TransferDetails } from "./transfer-details";

function Unavailable({ title, text }: { title: string; text: string }) {
  return (
    <header className="portal-intro">
      <h1>{title}</h1>
      <p>{text}</p>
      <Button asChild variant="outline"><Link href="/cursos">Ver cursos y charlas</Link></Button>
    </header>
  );
}

export async function Tracking({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let data, account, course;
  try {
    const id = trackingId(token);
    data = id ? await getTracking(id) : null;
    if (data) [account, course] = await Promise.all([getPaymentAccount(data.price_type), getTrackedCourse(data)]);
  } catch (error) {
    unstable_rethrow(error);
    return <Unavailable title="No pudimos consultar tu inscripción" text="Vuelve a intentarlo en unos momentos." />;
  }
  if (!data) return <Unavailable title="Este enlace no está disponible" text="Puede estar incompleto o vencido. Pide uno nuevo al equipo de ICIC." />;
  const balance = data.total === null ? null : (Math.round(data.total * 100) - Math.round(data.paid * 100)) / 100;
  const due = data.open && balance !== null && balance > 0;
  // Si la carta FECAP se rechaza, también se puede pagar por transferencia.
  const fecap = data.method === "fecap";
  const situation = !data.open ? "Esta inscripción está cancelada o el grupo cambió. Contacta al equipo."
    // Sin orden aún: el equipo revisa un contacto repetido. No se le revela al visitante.
    : balance === 0 && !data.paid && (data.status === "confirmada" || !data.order_id) ? "Tu inscripción está registrada. Te esperamos."
    : data.status === "confirmada" ? "Tu lugar está confirmado."
    : data.reviewing ? "Recibimos tu archivo y lo estamos revisando."
    : data.rejection ? "No pudimos validar tu archivo."
    : balance === null ? "El equipo está definiendo tu tarifa."
    : balance > 0 ? (data.paid > 0 ? "Recibimos un abono. Falta liquidar el saldo." : "Tu pago está pendiente.")
    : "Tu lugar aún no está confirmado. El equipo te contactará.";
  const amount = due ? balance : data.total;
  return (
    <div className="tracking">
      <div className="tracking-main">
        <section aria-labelledby="tracking-title">
          <h1 id="tracking-title">{situation}</h1>
          {data.open && data.rejection && !data.reviewing && <p className="notice notice-error mt-4">{data.rejection}</p>}
          <dl className="tracking-summary">
            {balance !== null && (
              <div className="tracking-amount">
                <dt>{due ? (data.paid > 0 ? "Falta por pagar" : "Total a pagar") : "Total"}</dt>
                <dd>{amount ? <>{mxn(amount)} <small>MXN</small></> : "Sin costo"}</dd>
                {!!data.total && data.invoice && <dd className="tracking-note">Con factura</dd>}
                {data.paid > 0 && !!balance && <dd className="tracking-note">Pagaste {mxn(data.paid)} de {mxn(data.total!)}</dd>}
              </div>
            )}
            <div><dt>Folio</dt><dd className="tabular-nums">{data.folio}</dd></div>
            <div><dt>Participante</dt><dd>{data.name}</dd></div>
          </dl>
        </section>
        {due && !data.reviewing && (
          <>
            {fecap && (
              <section className="space-y-4">
                <h2>Paga con FECAP</h2>
                <FecapLetter />
                <DocumentUpload token={token} kind="carta_fecap" />
              </section>
            )}
            {(!fecap || data.rejected_method === "fecap") && (
              <>
                <section className="space-y-4">
                  <h2>{data.method === "efectivo" ? "Paga en efectivo o por transferencia" : "Paga por transferencia"}</h2>
                  {data.method === "efectivo" && <p>Paga en las oficinas de ICIC–CMIC Aguascalientes y menciona tu folio. Si prefieres transferir, usa estos datos.</p>}
                  <TransferDetails account={account ?? null} name={data.name} course={data.course} folio={data.folio} prominent />
                </section>
                <section className="space-y-4">
                  <h2>Sube tu comprobante</h2>
                  <p>Lo revisamos y tu lugar queda confirmado al validar el pago completo.</p>
                  <DocumentUpload token={token} kind="comprobante" />
                </section>
              </>
            )}
          </>
        )}
        {data.open && data.invoice && (
          <section className="space-y-4">
            <h2>Factura</h2>
            {data.has_tax_certificate
              ? <p>Recibimos tu Constancia de Situación Fiscal.</p>
              : <DocumentUpload token={token} kind="constancia" />}
          </section>
        )}
      </div>
      <TrackedCourse title={data.course} edition={data.edition} course={course ?? null} />
    </div>
  );
}
