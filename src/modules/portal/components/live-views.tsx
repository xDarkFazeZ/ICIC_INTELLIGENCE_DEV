import { CourseImage } from "./course-image";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound, unstable_rethrow } from "next/navigation";
import { CalendarDays, Clock3, MapPin, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { priceQuote, mxn } from "@/modules/editions/pricing";
import { getPublicOfferings } from "../server/repository";
import { localDate, localTime, offeringHours } from "../format";
import { periodLabel } from "@/lib/period";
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
      <div>
        <header className="portal-intro">
          <h1>Pide información</h1>
          <p>Elige una actividad y dinos cómo contactarte. El registro es gratuito y no reserva un lugar.</p>
        </header>
        <InterestForm
          requestId={randomUUID()}
          options={offerings.map((item) => ({
            id: item.id,
            title: item.title + ", " + (item.label ?? periodLabel(item.period_month)),
          }))}
        />
      </div>
      <aside className="portal-note" aria-label="Capacitación para empresas">
        <h2>Si es para tu empresa</h2>
        <p>
          Elige la actividad más parecida y escribe en los comentarios el tema,
          cuántas personas son y para cuándo lo necesitan.
        </p>
        <Link href="/empresas">Ver opciones para empresas</Link>
      </aside>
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
  const course = all[0];
  const editions = all.map((item, index) => {
    const summary = offeringPrice(item);
    const formId = "interes-" + item.id;
    const editionName = item.label ?? periodLabel(item.period_month);
    const schedules = [
      ...new Set(
        item.sessions.map(
          (s) => localTime(s.starts_at) + " a " + localTime(s.ends_at),
        ),
      ),
    ];
    return (
      <div key={item.id} className="edition-layout">
        <div className="edition-content">
          {index === 0 && course.description && (
            <section className="course-about">
              <h2>Descripción</h2>
              <p>{course.description}</p>
            </section>
          )}
          <section
            id={"edicion-" + item.id}
            className="edition-section"
            aria-label={editionName}
          >
            <h2>{editionName}</h2>
            <p className="edition-lead">
              {offeringDateRange(item)}
              {schedules.length === 1 && ", " + schedules[0] + " h"}
            </p>
            <Button asChild className="edition-jump">
              <a href={"#" + formId}>Registrar mi interés</a>
            </Button>
            <h3>Lo que debes saber</h3>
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
                      " horas en " +
                      item.sessions.length +
                      (item.sessions.length === 1 ? " sesión" : " sesiones")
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
                    item.facilitator_status !== "confirmado" &&
                    ", por confirmar"}
                </dd>
              </div>
              <div>
                <dt>Lugar</dt>
                <dd>
                  {item.modality === "virtual"
                    ? "En línea, acceso por confirmar"
                    : (item.location ?? "Por confirmar") +
                      (item.location && !item.location_confirmed
                        ? ", por confirmar"
                        : "")}
                </dd>
              </div>
              <div>
                <dt>Temario</dt>
                <dd>
                  {item.syllabus_delivery === "individual"
                    ? "El equipo te lo comparte al contactarte"
                    : "Pídelo al equipo cuando te contacte"}
                </dd>
              </div>
              <div>
                <dt>Mínimo para abrir</dt>
                <dd>{item.min_participants} participantes</dd>
              </div>
            </dl>
            <h3>Tarifas</h3>
            {item.prices.length ? (
              <dl className="edition-prices">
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
                    <div key={price.id}>
                      <dt>{priceTypeLabel(price.price_type)}</dt>
                      <dd>
                        <strong>
                          {base.total === 0
                            ? "Sin costo"
                            : mxn(base.total) + " MXN"}
                        </strong>
                        {price.tax_mode === "invoice_optional" &&
                          base.total > 0 && (
                            <span>
                              Con factura {mxn(invoice.total)}, incluye{" "}
                              {Number(price.invoice_tax_rate)}% de IVA
                            </span>
                          )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : (
              <p>Tarifas por confirmar.</p>
            )}
            <p className="edition-note">
              El equipo confirma contigo qué tarifa te corresponde al tramitar
              la inscripción.
            </p>
            <h3>Sesiones</h3>
            {item.sessions.length > 0 && (
              <p className="edition-count">
                {item.sessions.length} {item.sessions.length === 1 ? "sesión" : "sesiones"}, {offeringHours(item)} horas en total
              </p>
            )}
            {item.sessions.length ? (
              <ul className="edition-sessions">
                {item.sessions.map((session) => (
                  <li key={session.id}>
                    <time dateTime={session.starts_at}>
                      {localDate(session.starts_at)}
                    </time>
                    <span>
                      {localTime(session.starts_at)} a{" "}
                      {localTime(session.ends_at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Las sesiones están por confirmar.</p>
            )}
            <p className="edition-note">Horarios de Aguascalientes.</p>
          </section>
        </div>
        <aside className="edition-aside" aria-label={"Registro de interés, " + editionName}>
          {index === 0 && (
            <div className="edition-aside-photo">
              <CourseImage offering={course} eager sizes="(min-width: 1024px) 380px, 100vw" />
            </div>
          )}
          <div className="edition-aside-body">
          <div className="edition-aside-price">
            <strong>{summary.label}</strong>
            <span>{summary.detail}</span>
          </div>
          <InterestForm
            anchorId={formId}
            requestId={randomUUID()}
            selectedId={item.id}
            options={[
              {
                id: item.id,
                title: item.title + ", " + editionName,
              },
            ]}
          />
          <p className="edition-note">
            Registrar tu interés no genera un cobro ni reserva un lugar. La
            apertura está sujeta a confirmación.
          </p>
          </div>
        </aside>
      </div>
    );
  });
  return (
    <>
      <header className="course-band">
        <div>
          <nav aria-label="Ruta de navegación" className="course-crumbs">
            <Link href={backHref}>Cursos</Link>
            {course.category && <span>{course.category}</span>}
          </nav>
          <h1>{course.title}</h1>
          <ul className="course-meta">
            <li><CalendarDays aria-hidden="true" />{offeringDateRange(course)}</li>
            {course.sessions.length > 0 && <li><Clock3 aria-hidden="true" />{offeringHours(course)} horas</li>}
            <li><MapPin aria-hidden="true" />{modalityLabel(course.modality)}</li>
            <li><UserRound aria-hidden="true" />{course.facilitator_name ?? (course.facilitator_role === "ponentes" ? "Ponentes" : "Instructor") + " por confirmar"}</li>
          </ul>
          {all.length > 1 && (
            <nav className="edition-navigation" aria-label="Elige una edición">
              {all.map((other) => (
                <a key={other.id} href={"#edicion-" + other.id}>
                  {other.label ?? periodLabel(other.period_month)}
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>
      {editions}
    </>
  );
}
