/** Mes (AAAA-MM) que ve el cliente: el actual o, si no tiene grupos, el siguiente que tenga. */
export function portalMonth(periods: string[], currentMonth: string) {
  return periods.map(p => p.slice(0, 7)).filter(p => p >= currentMonth).sort()[0] ?? null;
}
