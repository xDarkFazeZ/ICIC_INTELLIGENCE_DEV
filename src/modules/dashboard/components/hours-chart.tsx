import { unstable_rethrow } from "next/navigation";
import { Card } from "@/components/ui/card";
import { annualGroups } from "../server/repository";
import { personHours } from "../person-hours";

const months = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const number = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 2 });

export async function HoursChart({ month }: { month: string }) {
  const year = month.slice(0, 4);
  let result;
  try {
    result = personHours(await annualGroups(year));
  } catch (error) {
    unstable_rethrow(error);
    return <Card role="alert">No se pudieron consultar las horas-hombre de {year}.</Card>;
  }
  const { totals, missing } = result;
  const total = totals.reduce((sum, value) => sum + value, 0);
  const step = 50 * Math.max(1, Math.ceil(Math.max(...totals) / 400));
  const ticks = Math.max(4, Math.ceil(Math.max(...totals) / step));
  const limit = ticks * step;
  return (
    <Card className="mt-7" aria-labelledby="hours-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold" id="hours-heading">Horas-hombre por mes · {year}</h2>
        <p className="text-sm text-muted">Total anual <strong className="ml-2 text-lg text-foreground">{number.format(total)}</strong></p>
      </div>
      <p className="mt-1 text-sm text-muted">Inscripciones confirmadas × horas de todas las sesiones de cada edición, agrupadas por mes de programación.</p>
      <div className="hours-scroll" tabIndex={0} role="region" aria-label="Gráfica de horas-hombre">
        <div className="hours-plot">
          {Array.from({length: ticks+1}, (_, i) => (
            <div key={i} className="hours-line" aria-hidden="true" style={{bottom: i * 100 / ticks + "%"}}>
              <span>{number.format(i * step)}</span>
            </div>
          ))}
          {totals.map((value,i) => (
            <div key={months[i]} className="hours-column" data-active={Number(month.slice(5)) === i+1}>
              <span className="hours-month">{months[i]}</span>
              <span className="hours-point" style={{bottom: value * 100 / limit + "%"}}>
                <span>{number.format(value)}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      {missing > 0 && <p className="text-sm text-muted">Ediciones con inscripciones pendientes de contabilizar por falta de horarios: {missing}.</p>}
      {!total && !missing && <p className="text-sm text-muted">Aún no hay inscripciones confirmadas en este año.</p>}
    </Card>
  );
}
