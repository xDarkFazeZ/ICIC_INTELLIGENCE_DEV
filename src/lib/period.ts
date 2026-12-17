export const isMonth = (value: string) =>
  /^20\d{2}-(0[1-9]|1[0-2])$/.test(value);
export function monthDate(value: string) {
  if (!value) return null;
  if (!isMonth(value))
    throw new Error("Selecciona un mes válido entre 2000 y 2099.");
  return value + "-01";
}
export function periodLabel(date: string | null | undefined) {
  return date
    ? new Intl.DateTimeFormat("es-MX", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(date.slice(0, 7) + "-01T12:00:00Z"))
    : "Sin periodo";
}
export function periodArgs(period?: string) {
  return period === "sin-periodo"
    ? { p_unassigned: true }
    : period
      ? { p_period: monthDate(period)! }
      : {};
}
