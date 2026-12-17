import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound, unstable_rethrow } from "next/navigation";
import { Card } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import { priceQuote, mxn } from "@/modules/editions/pricing";
import { getPublicOfferings } from "../server/repository";
import { offeringDates, localDate, localTime, offeringHours } from "../format";
import { CourseCatalog } from "./course-catalog";
import { InterestForm } from "./interest-form";
export function PortalLoading() {
  return <Card role="status">Consultando la oferta de capacitación…</Card>;
}
export function PortalProblem() {
  return (
    <Card role="alert" className="space-y-3">
      <h2 className="font-semibold">No pudimos consultar la oferta</h2>
      <p className="text-sm text-muted">
        Vuelve a intentarlo en unos momentos. Las solicitudes requieren conexión
        para poder guardarse.
      </p>
      <Link className="text-sm text-primary underline" href="/cursos">
        Volver al catálogo
      </Link>
    </Card>
  );
}
export async function CatalogContent() {
  let offerings;
  try {
    offerings = await getPublicOfferings();
  } catch (e) {
    unstable_rethrow(e);
    return <PortalProblem />;
  }
  return <CourseCatalog offerings={offerings} />;
}
export async function InterestContent() {
  let view;
  try {
    const offerings = await getPublicOfferings();

    view = { offerings };
  } catch (e) {
    unstable_rethrow(e);
    return <PortalProblem />;
  }
  const { offerings } = view;
  return (
    <>
      <PageHeading
        title="Registra tu interés"
        description="Selecciona una actividad del catálogo y deja un medio de contacto para el seguimiento."
      />
      <div className="mx-auto max-w-2xl">
        <InterestForm
          requestId={randomUUID()}
          options={offerings.map((o) => ({
            id: o.id,
            title: o.title + " · " + (o.label ?? o.period_month),
          }))}
        />
      </div>
    </>
  );
}
export async function CourseContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  let view;
  try {
    const { slug } = await params;
    const all = (await getPublicOfferings()).filter((o) => o.slug === slug);
    if (!all.length) notFound();

    view = { all };
  } catch (e) {
    unstable_rethrow(e);
    return <PortalProblem />;
  }
  const { all } = view;
  return (
    <>
      <Link href="/cursos" className="text-sm text-primary underline">
        ← Volver al catálogo
      </Link>
      <PageHeading
        title={all[0].title}
        description={all[0].description ?? "Capacitación ICIC Aguascalientes"}
      />
      {all.map((o) => (
        <section
          key={o.id}
          className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]"
          aria-label={o.label ?? "Edición"}
        >
          <div className="space-y-5">
            <Card className="space-y-4">
              <h2 className="text-xl font-semibold">
                {o.label ?? "Próxima edición"}
              </h2>
              <p className="text-sm font-medium text-primary">
                {o.activity_type === "charla"
                  ? "Charla planeada"
                  : "Curso planeado"}{" "}
                · Registro de interés
              </p>
              <p className="text-sm leading-7">{offeringDates(o)}</p>
              <p className="text-sm">
                {offeringHours(o)} horas ·{" "}
                {o.modality ?? "Modalidad por confirmar"}
              </p>
              <ul className="space-y-2 border-t border-border pt-4 text-sm">
                {o.sessions.map((s) => (
                  <li key={s.id}>
                    {localDate(s.starts_at)} · {localTime(s.starts_at)} a{" "}
                    {localTime(s.ends_at)} hrs
                  </li>
                ))}
              </ul>
              <p className="text-sm">
                <strong>
                  {o.facilitator_role === "ponentes"
                    ? "Ponentes"
                    : "Instructor"}
                  :
                </strong>{" "}
                {o.facilitator_name ?? "Por confirmar"}
                {o.facilitator_name && o.facilitator_status !== "confirmado"
                  ? " (por confirmar)"
                  : ""}
              </p>
              <p className="text-sm">
                <strong>Ubicación:</strong> {o.location ?? "Por confirmar"}
                {o.location && !o.location_confirmed ? " (por confirmar)" : ""}
              </p>
              <p className="text-sm text-muted">
                Mínimo para abrir: {o.min_participants} participantes. Cupo
                máximo: {o.capacity ?? "por confirmar"}.
              </p>
            </Card>
            <Card className="space-y-4">
              <h2 className="text-xl font-semibold">
                Tarifas en pesos mexicanos
              </h2>
              {o.prices.map((p) => {
                const input = {
                  ...p,
                  base_amount: String(p.base_amount),
                  tax_amount: String(p.tax_amount),
                  invoice_tax_rate: String(p.invoice_tax_rate),
                };
                const base = priceQuote(input, false),
                  invoice = priceQuote(input, true);
                return (
                  <div
                    key={p.id}
                    className="border-b border-border pb-3 text-sm"
                  >
                    <p className="font-medium">
                      {(
                        {
                          afiliado: "Afiliado",
                          publico: "Público general",
                          estudiante: "Estudiante",
                        } as Record<string, string>
                      )[p.price_type] ?? p.price_type}
                      : {base.total === 0 ? "Sin costo" : mxn(base.total)}
                    </p>
                    {p.tax_mode === "invoice_optional" && base.total > 0 && (
                      <p className="mt-1 text-muted">
                        Con factura: {mxn(invoice.total)} (incluye{" "}
                        {Number(p.invoice_tax_rate)}% de IVA). Sin factura:{" "}
                        {mxn(base.total)}.
                      </p>
                    )}
                  </div>
                );
              })}
              {!o.prices.length && (
                <p className="text-sm text-muted">Tarifas por confirmar.</p>
              )}
              <p className="text-xs leading-6 text-muted">
                La tarifa se revisará con el equipo al tramitar la inscripción.
                Registrar interés no genera un cobro.
              </p>
            </Card>
            <Card>
              <h2 className="font-semibold">Temario</h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                {o.syllabus_delivery === "individual"
                  ? "El equipo compartirá el temario de manera individual durante el seguimiento."
                  : "Solicita el temario al equipo durante el seguimiento."}
              </p>
            </Card>
          </div>
          <InterestForm
            requestId={randomUUID()}
            selectedId={o.id}
            options={[
              {
                id: o.id,
                title: o.title + " · " + (o.label ?? o.period_month),
              },
            ]}
          />
        </section>
      ))}
    </>
  );
}
