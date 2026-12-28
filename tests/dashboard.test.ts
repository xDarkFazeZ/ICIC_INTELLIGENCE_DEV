import { test } from "node:test";
import assert from "node:assert/strict";
import { incomeByMonth, peopleByMonth, monthsEnding } from "../src/modules/dashboard/monthly";
import { personHours } from "../src/modules/dashboard/person-hours";

test("horas-hombre: 10 participantes por 20 horas son 200", () => {
  const sessions = Array.from({ length: 5 }, (_, i) => ({
    starts_at: `2027-01-1${i + 1}T14:00:00Z`, ends_at: `2027-01-1${i + 1}T18:00:00Z`,
  }));
  assert.equal(personHours([{ period: "2027-01-01", confirmed: 10, sessions }]).totals[0], 200);
});
test("los meses consecutivos cruzan el cambio de año", () => {
  assert.deepEqual(monthsEnding("2027-01", 3), ["2026-11", "2026-12", "2027-01"]);
});
test("cuenta personas por el mes del curso, sin repetir y sin otros años", () => {
  const row = (person_id: string, period_month: string | null) => ({ person_id, period_month });
  const { months, total } = peopleByMonth([
    row("a", "2027-01-01"), row("a", "2027-01-01"), row("b", "2027-01-01"),
    row("a", "2027-02-01"), row("c", "2026-12-01"), row("d", null),
  ], "2027");
  assert.deepEqual(months.slice(0, 3), [2, 1, 0]);
  assert.equal(total, 2);
});
test("los ingresos suman centavos exactos y separan la cobertura FECAP", () => {
  assert.deepEqual(incomeByMonth([
    { date: "2026-12-01", method: "efectivo", amount: 0.1 },
    { date: "2026-12-02", method: "transferencia", amount: 0.2 },
    { date: "2026-12-03", method: "fecap", amount: 500 },
    { date: "2026-10-03", method: "efectivo", amount: 900 },
  ], ["2026-11", "2026-12"]), { income: [0, 0.3], coverage: [0, 500] });
});
