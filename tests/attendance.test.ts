import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { attendanceBlock } from "../src/modules/editions/attendance";
import { attendanceFileName, attendanceSheet } from "../src/modules/editions/attendance-sheet";

const session = (day: string, from = "16:00", to = "20:00") =>
  ({ starts_at: day + "T" + from + ":00-06:00", ends_at: day + "T" + to + ":00-06:00" });
const list = {
  course: "Integración de Expedientes y Propuestas Técnicas", group: "Grupo 1",
  facilitatorRole: "Instructor", facilitator: "Persona de Prueba", modality: "Presencial", location: "Aula 1",
  sessions: [session("2027-02-01"), session("2027-01-25"), session("2027-01-26"), session("2027-01-29")],
  names: ["Úrsula Prueba", "Beto Prueba", "Álvaro Prueba", "=1+1", "Ñandú Prueba", "Zoe Prueba"],
};
test("asistencia: logotipo, curso, sesiones ordenadas y nombres en orden alfabético", async () => {
  const file = await attendanceSheet(list, readFileSync("public/ICIC.png"));
  if (process.env.ATTENDANCE_SAMPLE) writeFileSync(process.env.ATTENDANCE_SAMPLE, file);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(file as unknown as ExcelJS.Buffer);
  const sheet = book.worksheets[0];
  assert.equal(sheet.getImages().length, 1);
  assert.equal(sheet.getImages()[0].range.tl.nativeCol, 0);
  assert.equal(sheet.getCell("C1").value, list.course);
  assert.deepEqual(["C", "D", "E", "F"].map(c => sheet.getCell(c + "10").value), [25, 26, 29, 1]);
  assert.deepEqual(["C", "D", "E", "F"].map(c => sheet.getCell(c + "9").value), ["L", "M", "V", "L"]);
  assert.equal(sheet.getCell("C7").value, "ENERO");
  assert.equal(sheet.getCell("F7").value, "FEBRERO");
  const names = [11, 12, 13, 14, 15, 16].map(r => sheet.getCell("B" + r).value);
  // Un nombre que parece fórmula se guarda como texto.
  assert.deepEqual(names, ["=1+1", "Álvaro Prueba", "Beto Prueba", "Ñandú Prueba", "Úrsula Prueba", "Zoe Prueba"]);
});
test("asistencia: solo desde el mínimo, con sesiones y grupo vigente", () => {
  const edition = { confirmed: 10, min_participants: 10, status: "borrador", sessions: [1] };
  assert.equal(attendanceBlock(edition), null);
  assert.equal(attendanceBlock({ ...edition, confirmed: 25 }), null);
  assert.match(attendanceBlock({ ...edition, confirmed: 9 })!, /10 inscritos/);
  assert.ok(attendanceBlock({ ...edition, sessions: [] }));
  assert.ok(attendanceBlock({ ...edition, status: "cancelada" }));
  assert.ok(attendanceBlock({ ...edition, confirmed: 0, min_participants: 0 }));
  assert.equal(attendanceFileName("Diseño / BIM: básico", "Grupo 1"), "Asistencia-Diseno-BIM-basico-Grupo-1.xlsx");
});
