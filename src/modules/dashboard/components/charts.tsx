"use client";

import { useState, type ReactNode } from "react";
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Filler,
  LineController, LineElement, LinearScale, PointElement, Tooltip, type ChartOptions, type Plugin,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { useReducedMotion } from "motion/react";
import { useDarkMode } from "@/components/admin/theme";

Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler,
  LineController, LineElement, LinearScale, PointElement, Tooltip);

// Canvas no lee variables CSS: son los mismos tonos de globals.css.
const LIGHT = {
  red: "#b52632", area: "rgba(181,38,50,.09)", gray: "#a3a8b0", ink: "#23262b", soft: "#5f656e", grid: "#e8eaee",
  card: "#fff", tip: "#23262b", stages: ["#a3a8b0", "#dc7a83", "#a41f2b"],
};
const DARK: typeof LIGHT = {
  red: "#cf3f4c", area: "rgba(207,63,76,.18)", gray: "#8b919b", ink: "#e8eaed", soft: "#a9afb9", grid: "#363b43",
  card: "#1f2227", tip: "#3f454f", stages: ["#8b919b", "#f0a3aa", "#cf3f4c"],
};
const useColors = () => useDarkMode() ? DARK : LIGHT;
const FONT = { family: '"Instrument Sans Variable", Arial, sans-serif', size: 12 };
const number = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });
const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const compact = new Intl.NumberFormat("es-MX", { notation: "compact", maximumFractionDigits: 1 });

const tooltipFor = (colors: typeof LIGHT) => ({
  backgroundColor: colors.tip, titleFont: FONT, bodyFont: { ...FONT, size: 13 },
  padding: 10, cornerRadius: 6, boxPadding: 5,
});
function axes(colors: typeof LIGHT, format: (n: number) => string) {
  return {
    x: { grid: { display: false }, border: { color: colors.grid }, ticks: { color: colors.soft, font: FONT, maxRotation: 0, autoSkipPadding: 8 } },
    y: {
      beginAtZero: true, border: { display: false }, grid: { color: colors.grid },
      ticks: { color: colors.soft, font: FONT, maxTicksLimit: 6, precision: 0, callback: (v: string | number) => format(Number(v)) },
    },
  };
}

function Segments<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void;
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

/** Los mismos datos en texto, para lectores de pantalla o para copiarlos. */
function DataFallback({ caption, headers, rows }: { caption: string; headers: string[]; rows: string[][] }) {
  return (
    <details className="chart-data">
      <summary>Ver datos</summary>
      <div tabIndex={0} role="region" aria-label={caption}>
        <table>
          <caption className="sr-only">{caption}</caption>
          <thead><tr>{headers.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(([first, ...rest]) => (
              <tr key={first}><th scope="row">{first}</th>{rest.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// Escribe el valor sobre el punto del mes elegido y sobre el más alto.
const pointLabels: Plugin<"line"> = {
  id: "pointLabels",
  afterDatasetsDraw(chart) {
    const values = chart.data.datasets[0].data as number[];
    const { active = -1, ink = LIGHT.ink } = chart.data.datasets[0] as { active?: number; ink?: string };
    const peak = values.indexOf(Math.max(...values));
    const { ctx } = chart;
    ctx.save();
    ctx.font = `600 13px ${FONT.family}`;
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    for (const i of new Set([peak, active])) {
      const point = chart.getDatasetMeta(0).data[i];
      if (!point || !values[i]) continue;
      const text = number.format(values[i]), half = ctx.measureText(text).width / 2;
      ctx.fillText(text, Math.min(chart.width - half - 2, Math.max(chart.chartArea.left + half + 4, point.x)), point.y - 14);
    }
    ctx.restore();
  },
};

export function PersonHoursChart({ year, labels, values, active, children }: {
  year: string; labels: string[]; values: number[]; active: number; children?: ReactNode;
}) {
  const [mode, setMode] = useState<"mes" | "acumulado">("mes");
  const still = useReducedMotion();
  const colors = useColors();
  const running = values.map((_, i) => values.slice(0, i + 1).reduce((sum, v) => sum + v, 0));
  const data = mode === "mes" ? values : running;
  const options: ChartOptions<"line"> = {
    maintainAspectRatio: false,
    animation: still ? false : { duration: 500 },
    layout: { padding: { top: 26, right: 8 } },
    interaction: { mode: "index", intersect: false },
    plugins: { tooltip: { ...tooltipFor(colors), displayColors: false, callbacks: { label: c => number.format(Number(c.raw)) + " horas-hombre" } } },
    scales: axes(colors, n => number.format(n)),
  };
  const dataset = {
    data, active, ink: colors.ink, borderColor: colors.red, borderWidth: 2, tension: 0.3, cubicInterpolationMode: "monotone" as const,
    fill: true, backgroundColor: colors.area,
    pointRadius: data.map((_, i) => i === active ? 8 : 6), pointHoverRadius: 9, pointHitRadius: 18,
    pointBackgroundColor: colors.red, pointBorderColor: colors.card, pointBorderWidth: 2, clip: false as const,
  };
  return (
    <section className="panel chart-main" aria-labelledby="hours-title">
      <div className="section-head">
        <div>
          <h2 id="hours-title" className="section-title">Horas-hombre capacitadas en {year}</h2>
          <p>Participantes inscritos por las horas totales de cada curso</p>
        </div>
        <Segments label="Vista de horas-hombre" value={mode} onChange={setMode}
          options={[["mes", "Por mes"], ["acumulado", "Acumulado"]]} />
      </div>
      {children}
      <div className="chart-box is-tall">
        <Line role="img" aria-label={"Gráfica de puntos de horas-hombre en " + year + ". Los valores están en Ver datos."}
          data={{ labels, datasets: [dataset] }} options={options} plugins={[pointLabels]} />
      </div>
      <DataFallback caption={"Horas-hombre por mes en " + year} headers={["Mes", "Horas-hombre", "Acumulado"]}
        rows={labels.map((l, i) => [l, number.format(values[i]), number.format(running[i])])} />
    </section>
  );
}

export function StagesChart({ interested, preinscribed, enrolled }: {
  interested: number; preinscribed: number; enrolled: number;
}) {
  const still = useReducedMotion();
  const colors = useColors();
  const total = interested + preinscribed + enrolled;
  const parts = [["Interesados", interested, colors.stages[0]], ["Preinscritos", preinscribed, colors.stages[1]], ["Inscritos", enrolled, colors.stages[2]]] as const;
  return (
    <section className="panel" aria-labelledby="stages-title">
      <h2 id="stages-title">Avance de inscripciones</h2>
      <div className="doughnut">
        {total > 0 && <Doughnut role="img" aria-label="Distribución por etapa; los valores están debajo."
          data={{ labels: parts.map(p => p[0]), datasets: [{ data: parts.map(p => p[1]), backgroundColor: parts.map(p => p[2]), borderColor: colors.card, borderWidth: 2 }] }}
          options={{ cutout: "70%", maintainAspectRatio: false, animation: still ? false : { duration: 500 }, plugins: { tooltip: tooltipFor(colors) } }} />}
        <p><strong>{number.format(total)}</strong>registros</p>
      </div>
      <ul className="meter-list">
        {parts.map(([label, value, color]) => (
          <li key={label} style={{ "--meter": color } as React.CSSProperties}>
            <div className="meter-row">
              <span className="legend-key">{label}</span>
              <strong>{number.format(value)}</strong>
            </div>
            <div className="meter" aria-hidden="true"><span style={{ width: (total ? value * 100 / total : 0) + "%" }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Range = "6" | "12";
const ranges = [["6", "6 meses"], ["12", "12 meses"]] as const;
const bar = { borderRadius: 4, maxBarThickness: 24 };

export function PeopleChart({ year, labels, values, total }: { year: string; labels: string[]; values: number[]; total: number }) {
  const still = useReducedMotion();
  const colors = useColors();
  return (
    <section className="panel" aria-labelledby="people-title">
      <div className="section-head">
        <h2 id="people-title" className="section-title">Personas registradas en {year}</h2>
        <p>Por mes del curso</p>
      </div>
      <p className="chart-total"><strong>{number.format(total)}</strong> interesadas, preinscritas o inscritas</p>
      <div className="chart-box">
        <Bar role="img" aria-label="Personas registradas por mes del curso. Los valores están en Ver datos."
          data={{ labels, datasets: [{ label: "Personas", data: values, backgroundColor: colors.red, ...bar }] }}
          options={{ maintainAspectRatio: false, animation: still ? false : { duration: 500 }, interaction: { mode: "index", intersect: false }, plugins: { tooltip: { ...tooltipFor(colors), displayColors: false } }, scales: axes(colors, n => number.format(n)) }} />
      </div>
      <DataFallback caption="Personas registradas por mes del curso" headers={["Mes", "Personas"]}
        rows={labels.map((l, i) => [l, number.format(values[i])])} />
    </section>
  );
}

export function IncomeChart({ labels, income, coverage }: { labels: string[]; income: number[]; coverage: number[] }) {
  const [range, setRange] = useState<Range>("12");
  const still = useReducedMotion();
  const colors = useColors();
  const from = labels.length - Number(range);
  const sum = (list: number[]) => list.slice(from).reduce((a, b) => a + b, 0);
  const covered = coverage.some(v => v > 0);
  return (
    <section className="panel" aria-labelledby="income-title">
      <div className="section-head">
        <h2 id="income-title" className="section-title">Ingresos por mes</h2>
        <Segments label="Periodo de ingresos" value={range} onChange={setRange} options={ranges} />
      </div>
      <p className="chart-total">
        <span className="legend-key" style={{ "--meter": colors.red } as React.CSSProperties}><strong>{money.format(sum(income))}</strong> efectivo y transferencia</span>
        {covered && <span className="legend-key" style={{ "--meter": colors.gray } as React.CSSProperties}><strong>{money.format(sum(coverage))}</strong> cobertura FECAP</span>}
      </p>
      <div className="chart-box">
        <Bar role="img" aria-label="Ingresos validados por mes. Los valores están en Ver datos."
          data={{ labels: labels.slice(from), datasets: [
            { label: "Efectivo y transferencia", data: income.slice(from), backgroundColor: colors.red, ...bar },
            ...(covered ? [{ label: "Cobertura FECAP", data: coverage.slice(from), backgroundColor: colors.gray, ...bar }] : []),
          ] }}
          options={{ maintainAspectRatio: false, animation: still ? false : { duration: 500 }, interaction: { mode: "index", intersect: false },
            plugins: { tooltip: { ...tooltipFor(colors), callbacks: { label: c => c.dataset.label + ": " + money.format(Number(c.raw)) } } },
            scales: axes(colors, n => "$" + compact.format(n)) }} />
      </div>
      <DataFallback caption="Ingresos validados por mes" headers={["Mes", "Efectivo y transferencia", "FECAP"]}
        rows={labels.map((l, i) => [l, money.format(income[i]), money.format(coverage[i])])} />
    </section>
  );
}
