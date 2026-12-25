import { CircleCheck, Clock } from "lucide-react";
import { priceTypeLabel } from "@/modules/portal/presentation";
import { mxn, priceQuote } from "../pricing";
import type { EditionItem } from "../types";

const ZONE = "America/Mexico_City";
const dayLabel = new Intl.DateTimeFormat("es-MX", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: ZONE,
});
const hourLabel = new Intl.DateTimeFormat("es-MX", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: ZONE,
});

/** Ámbar solo si al equipo todavía le toca resolverlo. */
function Requirement({ ready, open, children }: { ready: boolean; open: boolean; children: string }) {
  const Icon = ready ? CircleCheck : Clock;
  return (
    <li>
      <span
        className={
          "inline-flex items-start gap-2 wrap-anywhere " +
          (ready
            ? "[&_svg]:text-success"
            : open
              ? "-mx-1.5 rounded-sm bg-warning-subtle px-1.5 font-medium text-warning"
              : "text-muted-foreground")
        }
      >
        <Icon aria-hidden="true" className="mt-0.75 size-3.5 shrink-0" />
        {children}
      </span>
    </li>
  );
}

export function ProgramSummary({ edition }: { edition: EditionItem }) {
  const { sessions } = edition;
  const hours = sessions.reduce(
    (total, s) =>
      total +
      (new Date(s.ends_at).getTime() - new Date(s.starts_at).getTime()) /
        3600000,
    0,
  );
  const open = !["finalizada", "cancelada"].includes(edition.status);
  const role =
    edition.facilitator_role === "ponentes" ? "Ponentes" : "Instructor";
  const facilitator = edition.facilitator_name
    ? edition.facilitator_status === "confirmado"
      ? `${role}: ${edition.facilitator_name}`
      : edition.facilitator_status === "propuesto"
        ? `${role}: ${edition.facilitator_name}, propuesto`
        : `${role}: ${edition.facilitator_name}, por confirmar`
    : `${role} por definir`;
  return (
    <>
      <section className="panel space-y-2">
        <h2>Para operar</h2>
        <ul className="space-y-2 text-sm">
          <Requirement
            open={open}
            ready={!!edition.facilitator_name && edition.facilitator_status === "confirmado"}
          >
            {facilitator}
          </Requirement>
          <Requirement open={open} ready={!!edition.location && edition.location_confirmed}>
            {edition.location
              ? edition.location + (edition.location_confirmed ? "" : ", por confirmar")
              : "Ubicación por definir"}
          </Requirement>
          <Requirement open={open} ready={edition.syllabus_delivery !== "pendiente"}>
            {edition.syllabus_delivery === "individual"
              ? "Temario: se comparte individualmente"
              : edition.syllabus_delivery === "incluido"
                ? "Temario incluido"
                : "Temario por definir"}
          </Requirement>
          <Requirement open={open} ready={sessions.length > 0}>
            {sessions.length
              ? `${sessions.length} ${sessions.length === 1 ? "sesión" : "sesiones"}, ${hours.toLocaleString("es-MX")} horas`
              : "Sesiones por definir"}
          </Requirement>
        </ul>
      </section>
      {sessions.length > 0 && (
        <section className="panel space-y-2" aria-label="Sesiones programadas">
          <h2>Sesiones</h2>
          <ol className="space-y-1.5 text-sm tabular-nums">
            {sessions.map((s) => (
              <li key={s.id} className="grid grid-cols-[7rem_1fr] gap-3">
                <time dateTime={s.starts_at} className="text-muted-foreground">
                  {dayLabel.format(new Date(s.starts_at))}
                </time>
                <span>
                  {hourLabel.format(new Date(s.starts_at))} a{" "}
                  {hourLabel.format(new Date(s.ends_at))}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-[13px] text-muted-foreground">Horario de Aguascalientes</p>
        </section>
      )}
    </>
  );
}

export function ProgramPrices({ edition }: { edition: EditionItem }) {
  return (
    <section className="panel space-y-2" aria-label="Tarifas de la edición">
      <h2>Tarifas</h2>
      {edition.prices.length ? (
        <ul className="divide-y divide-border">
          {edition.prices.map((p) => {
            const input = {
              ...p,
              base_amount: String(p.base_amount),
              tax_amount: String(p.tax_amount),
              invoice_tax_rate: String(p.invoice_tax_rate),
            };
            const invoice = priceQuote(input, true);
            return (
              <li
                key={p.id}
                className="flex flex-wrap items-baseline justify-between gap-x-6 py-2.5"
              >
                <span className="font-medium">{priceTypeLabel(p.price_type)}</span>
                <span className="tabular-nums">
                  {p.tax_mode === "invoice_optional"
                    ? `${mxn(Number(p.base_amount))} sin factura, ${mxn(invoice.total)} con factura (IVA ${p.invoice_tax_rate}%: ${mxn(invoice.tax)})`
                    : invoice.total === 0
                      ? "Sin costo"
                      : `${mxn(invoice.total)} precio final`}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Tarifas por definir.</p>
      )}
    </section>
  );
}
