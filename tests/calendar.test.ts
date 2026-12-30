import { test } from "node:test";
import assert from "node:assert/strict";
import { posterUrl } from "../src/modules/calendar/poster";
import {
  calendarBars,
  addDays,
  dateKey,
  isDateKey,
  monthDays,
  monthUtcRange,
  moveMonth,
} from "../src/modules/calendar/model";
test("calendario: enero de 2027 respeta semanas de lunes a domingo y fechas reales", () => {
  const days = monthDays("2027-01");
  assert.equal(days.length, 35);
  assert.equal(days[0], "2026-12-28");
  assert.equal(days[4], "2027-01-01");
  assert.equal(days.at(-1), "2027-01-31");
  assert.equal(new Set(days).size, 35);
  assert.equal(
    monthDays("2028-02").filter((d) => d.startsWith("2028-02")).length,
    29,
  );
});
test("calendario: navegar cambia de año y rechaza días inexistentes", () => {
  assert.equal(moveMonth("2027-01", -1), "2026-12");
  assert.equal(moveMonth("2026-12", 1), "2027-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(isDateKey("2027-02-29"), false);
  assert.equal(isDateKey("2027-01-32"), false);
  assert.equal(isDateKey("2027-13-01"), false);
  assert.equal(isDateKey("2028-02-29"), true);
  assert.throws(() => monthDays("2027-99"));
});
test("calendario: los límites del mes usan Aguascalientes y respetan cambios históricos de horario", () => {
  assert.deepEqual(monthUtcRange("2027-01"), {
    from: "2027-01-01T06:00:00.000Z",
    to: "2027-02-01T06:00:00.000Z",
  });
  assert.equal(monthUtcRange("2021-07").from, "2021-07-01T05:00:00.000Z");
  assert.equal(monthUtcRange("2027-07").from, "2027-07-01T06:00:00.000Z");
  assert.equal(dateKey("2027-01-15T00:30:00Z"), "2027-01-14");
  assert.equal(dateKey("2027-01-01T05:59:59Z"), "2026-12-31");
});

test("agrupa la semana, respeta huecos, solapamientos y lunes", () => {
  const days = monthDays("2027-01").slice(7, 15);
  const sessions = new Map(days.map((day,i) => [day, (i === 2 ? ["a"] : ["a","b"]).map(id => ({
    edition_id: id, starts_at: day+"T15:00:00Z", ends_at: day+"T16:00:00Z"
  } as import("../src/modules/calendar/types").CalendarSession))]));
  const bars = calendarBars("2027-01", sessions);
  assert.deepEqual(bars.get(days[0])?.map(b => [b.days.length,b.row]), [[7,1],[2,2]]);
  assert.equal(bars.get(days[3])?.[0].days.length,4);
  assert.equal(bars.get(days[7])?.[0].days.length,1);
});
test("calendario: la imagen mensual solo usa rutas generadas por el servidor", () => {
  const base = "https://ejemplo.supabase.co", name = "3f2b8c1e-5d47-4a90-8b6f-0c9d1e2f3a4b.webp";
  assert.equal(posterUrl("2027-01", name, base), base + "/storage/v1/object/public/calendarios/2027-01/" + name);
  assert.equal(posterUrl("2027-13", name, base), undefined);
  assert.equal(posterUrl("2027-01", "../" + name, base), undefined);
  assert.equal(posterUrl("2027-01", ".emptyFolderPlaceholder", base), undefined);
});
