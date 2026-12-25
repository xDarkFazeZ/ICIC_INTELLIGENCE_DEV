/** Los n meses que terminan en `last` (AAAA-MM), del más antiguo al más reciente. */
export function monthsEnding(last: string, n: number) {
  const [year, month] = last.split("-").map(Number);
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(year, month - 1 - (n - 1 - i), 1)).toISOString().slice(0, 7));
}

export function countByMonth(dates: string[], months: string[]) {
  const totals = months.map(() => 0);
  for (const date of dates) {
    const i = months.indexOf(date.slice(0, 7));
    if (i >= 0) totals[i]++;
  }
  return totals;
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
