import { CourseImage } from "./course-image";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound, unstable_rethrow } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { priceQuote, mxn } from "@/modules/editions/pricing";
import { getPublicOfferings } from "../server/repository";
import { offeringDates, localDate, localTime, offeringHours } from "../format";
import {
  modalityLabel,
  offeringDateRange,
  offeringPrice,
  priceTypeLabel,
} from "../presentation";
import { catalogHref, readCatalogQuery } from "../catalog-query";
import { CourseCatalog } from "./course-catalog";
import { InterestForm } from "./interest-form";

export function PortalLoading() {
  return (
    <div className="store-loading" role="status">
      <p>Consultando la oferta de capacitación…</p>
      <div className="store-loading-block" aria-hidden="true" />
      <div className="store-loading-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} />
        ))}
      </div>
    </div>
  );
}
export function PortalProblem() {
  return (
    <div className="store-empty" role="alert">
      <h2>No pudimos consultar la oferta</h2>
      <p>
        Vuelve a intentarlo en unos momentos. Las solicitudes requieren conexión
        para poder guardarse.
      </p>
      <Button asChild variant="outline">
        <Link href="/cursos">Volver al catálogo</Link>
      </Button>
    </div>
  );
}
export async function CatalogContent() {
  let offerings;
  try {
    offerings = await getPublicOfferings();
  } catch (error) {
    unstable_rethrow(error);
    return <PortalProblem />;
  }
  return <CourseCatalog offerings={offerings} />;
}
export async function InterestContent() {
  let offerings;
  try {
    offerings = await getPublicOfferings();
  } catch (error) {
    unstable_rethrow(error);
    return <PortalProblem />;
  }
  return (
    <div className="portal-transaction">
      <div className="portal-transaction-intro">
        <p className="store-eyebrow">Registro de interés</p>
        <h1>Tu próxima capacitación empieza con una conversación.</h1>
        <p>
          Elige una actividad y deja un medio de contacto. El equipo de ICIC
          revisará tu solicitud para darle seguimiento.
        </p>
        <p>
          Este registro no genera cobros, no reserva un lugar ni confirma una
          inscripción.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/cursos">
            <ArrowLeft aria-hidden="true" />
            Explorar capacitaciones
          </Link>
        </Button>
      </div>
      <InterestForm
        requestId={randomUUID()}
        options={offerings.map((item) => ({
          id: item.id,
          title: item.title + " · " + (item.label ?? item.period_month),
        }))}
      />
    </div>
  );
}
export async function CourseContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  let all;
  try {
    const { slug } = await params;
    all = (await getPublicOfferings()).filter((item) => item.slug === slug);
    if (!all.length) notFound();
  } catch (error) {
    unstable_rethrow(error);
    return <PortalProblem />;
  }
  const query = new URLSearchParams();
  const context = searchParams ? await searchParams : {};
  for (const key of ["q", "categoria", "modalidad", "mes", "orden"]) {
    const value = context[key];
    if (typeof value === "string") query.set(key, value);
  }
  const backHref = catalogHref(readCatalogQuery(query));
  return (
    <>
      <nav className="store-breadcrumb" aria-label="Ruta de navegación">
        <Link href={backHref}>
          <ArrowLeft className="mr-2 size-3.5" aria-hidden="true" />
          Capacitaciones
        </Link>
        <span aria-hidden="true">/</span>
        <span>Detalle del curso</span>
      </nav>
      <header className="course-detail-heading">
        <div>
          <p className="store-eyebrow">
            {all[0].category ?? "Capacitación profesional"}
          </p>
          <h1>{all[0].title}</h1>
          <p>
            {all[0].description ??
              "Conoce las fechas, las condiciones de la actividad y las tarifas. Registra tu interés para recibir seguimiento del equipo de ICIC."}
          </p>
        </div>
        <div className="course-detail-image">
          <CourseImage
            offering={all[0]}
            eager
            sizes="(min-width: 1024px) 40vw, 100vw"
          />
        </div>
      </header>
      {all.length > 1 && (
        <nav className="edition-navigation" aria-label="Elige una edición">
          {all.map((item) => (
            <Button key={item.id} asChild variant="outline">
              <a href={"#edicion-" + item.id}>
                {item.label ?? item.period_month}
              </a>
            </Button>
          ))}
        </nav>
      )}
      {all.map((item) => {
        const summary = offeringPrice(item);
        const formId = "interes-" + item.id;
        return (
          <section
            key={item.id}
            id={"edicion-" + item.id}
            className="edition-section"
            aria-label={item.label ?? "Edición"}
          >
            <div className="edition-layout">
              <div className="edition-content">
                <section>
                  <p className="store-eyebrow">
                    {item.activity_type === "charla" ? "Charla" : "Curso"} en
                    planeación · Registro de interés
                  </p>
                  <h2>{item.label ?? "Próxima edición"}</h2>
                  <p>{offeringDates(item)}</p>
                  <dl className="edition-facts">
                    <div>
                      <dt>Modalidad</dt>
                      <dd>{modalityLabel(item.modality)}</dd>
                    </div>
                    <div>
                      <dt>Duración</dt>
                      <dd>
                        {item.sessions.length
                          ? offeringHours(item) +
                            " horas · " +
                            item.sessions.length +
                            (item.sessions.length === 1
                              ? " sesión"
                              : " sesiones")
                          : "Por confirmar"}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {item.facilitator_role === "ponentes"
                          ? "Ponentes"
                          : "Instructor"}
                      </dt>
                      <dd>
                        {item.facilitator_name ?? "Por confirmar"}
                        {item.facilitator_name &&
                        item.facilitator_status !== "confirmado"
                          ? " · Por confirmar"
                          : ""}
                      </dd>
                    </div>
                    <div>
                      <dt>Ubicación</dt>
                      <dd>
                        {item.modality === "virtual"
                          ? "En línea · Detalles de acceso por confirmar"
                          : (item.location ?? "Por confirmar") +
                            (item.location && !item.location_confirmed
                              ? " · Por confirmar"
                              : "")}
                      </dd>
                    </div>
                  </dl>
                </section>
                <section>
                  <h3>Fechas y horarios</h3>
                  {item.sessions.length ? (
                    <ul className="edition-sessions">
                      {item.sessions.map((session) => (
                        <li key={session.id}>
                          <time dateTime={session.starts_at}>
                            {localDate(session.starts_at)}
                          </time>
                          <span>
                            {localTime(session.starts_at)} a{" "}
                            {localTime(session.ends_at)} hrs
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Las sesiones están por confirmar.</p>
                  )}
                  <p className="text-sm text-muted">
                    Horarios de Aguascalientes.
                  </p>
                </section>
                <section>
                  <h3>Tarifas y condiciones</h3>
                  <dl>
                    {item.prices.map((price) => {
                      const input = {
                        ...price,
                        base_amount: String(price.base_amount),
                        tax_amount: String(price.tax_amount),
                        invoice_tax_rate: String(price.invoice_tax_rate),
                      };
                      const base = priceQuote(input, false),
                        invoice = priceQuote(input, true);
                      return (
                        <div key={price.id} className="edition-price-row">
                          <dt>{priceTypeLabel(price.price_type)}</dt>
                          <dd>
                            <strong>
                              {base.total === 0
                                ? "Sin costo"
                                : mxn(base.total) + " MXN"}
                            </strong>
                            {price.tax_mode === "invoice_optional" &&
                              base.total > 0 && (
                                <span className="block">
                                  Con factura: {mxn(invoice.total)} MXN (incluye{" "}
                                  {Number(price.invoice_tax_rate)}% de IVA). Sin
                                  factura: {mxn(base.total)} MXN.
                                </span>
                              )}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  {!item.prices.length && <p>Tarifas por confirmar.</p>}
                  <p className="text-sm text-muted">
                    La tarifa aplicable se revisará con el equipo al tramitar la
                    inscripción. Registrar interés no genera un cobro.
                  </p>
                </section>
                <section>
                  <h3>Temario</h3>
                  <p className="text-muted">
                    {item.syllabus_delivery === "individual"
                      ? "El equipo compartirá el temario de manera individual durante el seguimiento."
                      : "Solicita el temario al equipo durante el seguimiento."}
                  </p>
                </section>
              </div>
              <aside
                className="edition-summary"
                aria-label="Resumen de la edición"
              >
                <p className="store-eyebrow">
                  {item.label ?? "Edición planeada"}
                </p>
                <h3>{summary.label}</h3>
                <p>
                  {summary.detail} Consulta las tarifas y condiciones para cada
                  participante.
                </p>
                <Button asChild>
                  <a href={"#" + formId}>
                    Registrar mi interés
                    <ArrowRight aria-hidden="true" />
                  </a>
                </Button>
                <dl>
                  <div>
                    <dt>Fechas</dt>
                    <dd>{offeringDateRange(item)}</dd>
                  </div>
                  <div>
                    <dt>Modalidad</dt>
                    <dd>{modalityLabel(item.modality)}</dd>
                  </div>
                  <div>
                    <dt>Mínimo para abrir</dt>
                    <dd>{item.min_participants} participantes</dd>
                  </div>
                  <div>
                    <dt>Cupo máximo</dt>
                    <dd>{item.capacity ?? "Por confirmar"}</dd>
                  </div>
                </dl>
                <p>
                  Solicitar información no reserva un lugar. La apertura está
                  sujeta a confirmación.
                </p>
              </aside>
            </div>
            <div className="edition-interest">
              <div>
                <p className="store-eyebrow">Tu siguiente paso</p>
                <h2>¿Te interesa esta capacitación?</h2>
                <p>
                  Deja tus datos para que el equipo te contacte sobre esta
                  edición. Podrás consultar las condiciones antes de tramitar
                  una inscripción.
                </p>
              </div>
              <InterestForm
                anchorId={formId}
                requestId={randomUUID()}
                selectedId={item.id}
                options={[
                  {
                    id: item.id,
                    title:
                      item.title + " · " + (item.label ?? item.period_month),
                  },
                ]}
              />
            </div>
          </section>
        );
      })}
    </>
  );
}
