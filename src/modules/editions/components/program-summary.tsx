import { Card } from "@/components/ui/card";
import { mxn, priceQuote } from "../pricing";
import type { EditionItem } from "../types";
export function ProgramSummary({ edition }: { edition: EditionItem }) {
  const label = new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  });
  const hours = edition.sessions.reduce(
    (total, s) =>
      total +
      (new Date(s.ends_at).getTime() - new Date(s.starts_at).getTime()) /
        3600000,
    0,
  );
  return (
    <Card className="space-y-6">
      <h2 className="section-title">
        {edition.activity_type === "charla" ? "Programa y tarifas de la charla" : "Programa y tarifas"}
      </h2>
      <dl className="grid gap-4 text-sm leading-6 md:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">
            {edition.facilitator_role === "ponentes"
              ? "Ponentes"
              : "Instructor"}
          </dt>
          <dd>
            {edition.facilitator_name ?? "Por definir"},{" "}
            {edition.facilitator_status === "confirmado"
              ? "confirmado"
              : edition.facilitator_status === "propuesto"
                ? "propuesto, por confirmar"
                : "por confirmar"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Ubicación</dt>
          <dd>
            {edition.location ?? "Por definir"},{" "}
            {edition.location_confirmed ? "confirmada" : "por confirmar"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Participantes para apertura</dt>
          <dd>
            Mínimo {edition.min_participants}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Temario</dt>
          <dd>
            {edition.syllabus_delivery === "individual"
              ? "Se compartirá individualmente"
              : edition.syllabus_delivery === "incluido"
                ? "Incluido en la edición"
                : "Por definir"}
          </dd>
        </div>
      </dl>
      <section className="space-y-3" aria-label="Sesiones programadas">
        <h3 className="font-medium">
          {edition.sessions.length}{" "}
          {edition.sessions.length === 1 ? "sesión" : "sesiones"},{" "}
          {hours.toLocaleString("es-MX")} horas
        </h3>
        <p className="text-xs text-muted-foreground">Horario de Aguascalientes</p>
        {edition.sessions.length ? (
          <ol className="divide-y divide-border border-y border-border">
            {edition.sessions.map((s) => (
              <li
                key={s.id}
                className="py-2.5 tabular-nums"
              >
                {label.formatRange(new Date(s.starts_at), new Date(s.ends_at))}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">Sesiones por definir.</p>
        )}
      </section>
      <section className="space-y-3" aria-label="Tarifas de la edición">
        <h3 className="font-medium">Tarifas en pesos mexicanos</h3>
        {edition.prices.length ? (
          <ul className="divide-y divide-border border-y border-border">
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
                  <span className="font-medium">
                    {(
                      {
                        afiliado: "Afiliado",
                        publico: "Público general",
                        estudiante: "Estudiante",
                      } as Record<string, string>
                    )[p.price_type] ?? p.price_type}
                  </span>
                  <p>
                    {p.tax_mode === "invoice_optional"
                      ? `${mxn(Number(p.base_amount))} sin factura, ${mxn(invoice.total)} con factura (IVA ${p.invoice_tax_rate}%: ${mxn(invoice.tax)})`
                      : invoice.total === 0
                        ? "Sin costo"
                        : `${mxn(invoice.total)} precio final`}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Tarifas por definir.</p>
        )}
      </section>
    </Card>
  );
}
