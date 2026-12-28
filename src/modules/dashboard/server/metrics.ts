import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { dateKey } from "@/modules/calendar/model";
import { incomeByMonth, peopleByMonth } from "../monthly";

const timeout = () => AbortSignal.timeout(15000);
const PAGE = 500;

/** Lee todas las páginas; una respuesta incompleta daría totales falsos. */
async function allPages<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error || !data) throw new Error("METRICS_UNAVAILABLE");
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

/** Personas por mes del curso en el año, ingresos validados de los meses indicados y etapas de inscripción. */
export async function getMonthlyMetrics(months: string[], year: string) {
  const db = await getPrototypeDatabase();
  // Un día de margen: el mes se decide después, con la hora de México.
  const since = new Date(Date.parse(months[0] + "-01T00:00:00Z") - 86400000).toISOString();
  const stage = async (status: "interesada" | "preinscrita" | "confirmada") => {
    const { count, error } = await db.from("icic_directory")
      .select("id", { count: "exact", head: true }).eq("status", status).abortSignal(timeout());
    if (error) throw new Error("METRICS_UNAVAILABLE");
    return count ?? 0;
  };
  const [people, payments, interested, preinscribed, enrolled] = await Promise.all([
    allPages((from, to) => db.from("icic_directory").select("id,person_id,period_month")
      .gte("period_month", year + "-01-01").lte("period_month", year + "-12-31")
      .order("id").range(from, to).abortSignal(timeout())),
    allPages((from, to) => db.from("payments").select("id,method,validated_amount,validated_at")
      .eq("status", "validado").gte("validated_at", since)
      .order("id").range(from, to).abortSignal(timeout())),
    stage("interesada"), stage("preinscrita"), stage("confirmada"),
  ]);
  return {
    people: peopleByMonth(people, year),
    ...incomeByMonth(payments.map(p => ({
      date: p.validated_at ? dateKey(p.validated_at) : "",
      method: p.method,
      amount: Number(p.validated_amount),
    })), months),
    stages: { interested, preinscribed, enrolled },
  };
}
