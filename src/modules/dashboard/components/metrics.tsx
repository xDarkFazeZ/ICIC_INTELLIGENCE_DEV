import type { ReactNode } from "react";
import { io } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { CalendarCheck, Clock3 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { periodLabel } from "@/lib/period";
import { mxn } from "@/modules/editions/pricing";
import { dateKey } from "@/modules/calendar/model";
import { monthsEnding } from "../monthly";
import { personHours } from "../person-hours";
import { annualGroups } from "../server/repository";
import { getMonthlyMetrics } from "../server/metrics";
import { IncomeChart, PeopleChart, PersonHoursChart, StagesChart } from "./charts";

const number = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });
const short = (month: string, year = false) =>
  new Intl.DateTimeFormat("es-MX", { month: "short", ...(year ? { year: "2-digit" } : {}), timeZone: "UTC" })
    .format(new Date(month + "-01T12:00:00Z")).replace(".", "").replace(/^./, c => c.toUpperCase());

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values);
  if (!max) return null;
  const points = values.map((v, i) =>
    `${(i * 200 / (values.length - 1)).toFixed(1)},${(42 - v * 36 / max).toFixed(1)}`).join(" ");
  return (
    <svg className="spark" viewBox="0 0 200 48" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,48 ${points} 200,48`} fill="currentColor" opacity=".14" />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

function Kpi({ label, value, note, trend, tone }: {
  label: string; value: string; note: ReactNode; trend: number[]; tone: string;
}) {
  return (
    <li className="kpi" data-tone={tone}>
      <p className="kpi-label">{label}</p>
      <p className="kpi-value">{value}</p>
      <p className="kpi-note">{note}</p>
      <Sparkline values={trend} />
    </li>
  );
}

const change = (now: number, before: number, format: (n: number) => string) =>
  now === before ? "Igual que el mes anterior"
    : `${format(Math.abs(now - before))} ${now > before ? "más" : "menos"} que el mes anterior`;

export function MetricsLoading() {
  return (
    <div role="status" className="stack">
      <p className="sr-only">Calculando indicadores…</p>
      <div className="kpi-grid" aria-hidden="true">
        {[0, 1, 2, 3].map(i => <div key={i} className="h-38 animate-pulse rounded-panel bg-[#dfe2e6]" />)}
      </div>
      <div className="h-96 animate-pulse rounded-panel bg-[#e4e7eb]" aria-hidden="true" />
    </div>
  );
}

export async function DashboardMetrics({ month }: { month: string }) {
  const year = month.slice(0, 4), active = Number(month.slice(5)) - 1;
  let view;
  try {
    // El reloj se lee en cada consulta, no al precargar la página.
    await io();
    const current = dateKey(new Date()).slice(0, 7);
    const months = monthsEnding(current, 12);
    const [groups, monthly] = await Promise.all([annualGroups(year), getMonthlyMetrics(months, year)]);
    const enrolled = Array<number>(12).fill(0);
    for (const g of groups) enrolled[Number(g.period.slice(5, 7)) - 1] += g.confirmed;
    view = { current, months, monthly, enrolled, hours: personHours(groups) };
  } catch (error) {
    unstable_rethrow(error);
    return <Card role="alert">No se pudieron consultar los indicadores. Los pendientes y grupos de abajo siguen disponibles.</Card>;
  }
  const { current, months, monthly, enrolled, hours } = view;
  const total = hours.totals.reduce((a, b) => a + b, 0);
  const { people, income, coverage, stages } = monthly;
  const labels = months.map(m => short(m, true));
  return (
    <div className="stack">
      <ul className="kpi-grid">
        <Kpi tone="red" label={"Horas-hombre en " + year} value={number.format(total)} trend={hours.totals}
          note={number.format(hours.totals[active]) + " en " + periodLabel(month)} />
        <Kpi tone="ink" label={"Personas registradas para " + periodLabel(month)} value={number.format(people.months[active])} trend={people.months}
          note={number.format(people.total) + " en todo " + year} />
        <Kpi tone="deep" label={"Ingresos de " + periodLabel(current)} value={mxn(income[11])} trend={income}
          note={change(income[11], income[10], mxn)} />
        <Kpi tone="gray" label={"Inscritos en " + periodLabel(month)} value={number.format(enrolled[active])} trend={enrolled}
          note={number.format(enrolled.reduce((a, b) => a + b, 0)) + " en todo " + year} />
      </ul>
      <div className="dash-main">
        <PersonHoursChart year={year} active={active} values={hours.totals}
          labels={hours.totals.map((_, i) => short(`${year}-${String(i + 1).padStart(2, "0")}`))}>
          <dl className="chart-facts">
            <div><span aria-hidden="true"><Clock3 /></span><dt>Total de {year}</dt><dd>{number.format(total)}</dd></div>
            <div><span aria-hidden="true"><CalendarCheck /></span><dt className="first-letter:uppercase">{periodLabel(month)}</dt><dd>{number.format(hours.totals[active])}</dd></div>
          </dl>
          {hours.missing > 0 && (
            <p className="chart-warning">
              {hours.missing === 1 ? "Falta sumar 1 grupo con inscritos que no tiene horario." : `Falta sumar ${hours.missing} grupos con inscritos que no tienen horario.`}
            </p>
          )}
        </PersonHoursChart>
        <StagesChart {...stages} />
      </div>
      <div className="dash-half">
        <PeopleChart year={year} values={people.months} total={people.total}
          labels={people.months.map((_, i) => short(`${year}-${String(i + 1).padStart(2, "0")}`))} />
        <IncomeChart labels={labels} income={income} coverage={coverage} />
      </div>
    </div>
  );
}
