/** Los n meses que terminan en `last` (AAAA-MM), del más antiguo al más reciente. */
export function monthsEnding(last: string, n: number) {
  const [year, month] = last.split("-").map(Number);
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(year, month - 1 - (n - 1 - i), 1)).toISOString().slice(0, 7));
}

/** Personas distintas por mes del curso. Quien aparece en dos cursos del mismo mes cuenta una vez. */
export function peopleByMonth(rows: { person_id: string; period_month: string | null }[], year: string) {
  const months = Array.from({ length: 12 }, () => new Set<string>());
  for (const { person_id, period_month } of rows)
    if (period_month?.startsWith(year + "-")) months[Number(period_month.slice(5, 7)) - 1]?.add(person_id);
  return { months: months.map(m => m.size), total: new Set(months.flatMap(m => [...m])).size };
}

/** FECAP es cobertura, no efectivo: se suma aparte. Se trabaja en centavos. */
export function incomeByMonth(
  payments: { date: string; method: string; amount: number }[],
  months: string[],
) {
  const income = months.map(() => 0), coverage = months.map(() => 0);
  for (const { date, method, amount } of payments) {
    const i = months.indexOf(date.slice(0, 7));
    if (i >= 0) (method === "fecap" ? coverage : income)[i] += Math.round(amount * 100);
  }
  return { income: income.map(c => c / 100), coverage: coverage.map(c => c / 100) };
}
