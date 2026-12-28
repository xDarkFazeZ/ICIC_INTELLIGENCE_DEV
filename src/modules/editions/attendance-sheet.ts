import ExcelJS from "exceljs";

const ZONE = "America/Mexico_City";
const RED = "FFB52632";
const INK = "FF2F333A";
const LINE = { style: "thin", color: { argb: "FF9AA0A8" } } as const;
const BOX = { top: LINE, left: LINE, bottom: LINE, right: LINE };
const marks = [
  ["✓", "Asistió", "FFE3F2E9", "FF16734F"],
  ["✗", "Faltó", "FFFBE3E5", "FFB52632"],
  ["T", "Llegó tarde", "FFFFF2B3", "FF5C4A00"],
  ["J", "Falta justificada", "FFD6EAF8", "FF1B4F72"],
] as const;

export type AttendanceList = {
  course: string;
  group: string;
  facilitatorRole: string;
  facilitator: string;
  modality: string;
  location: string;
  sessions: { starts_at: string; ends_at: string }[];
  names: string[];
};

const part = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-MX", { timeZone: ZONE, ...options }).format(new Date(value));
const time = (value: string) => part(value, { hour: "2-digit", minute: "2-digit", hour12: false });
const dayKey = (value: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date(value));
/** Número de semana, de lunes a domingo, para agrupar sesiones. */
const weekKey = (value: string) => Math.floor((Date.parse(dayKey(value) + "T00:00:00Z") / 86400000 + 3) / 7);
const upper = (value: string) => value.toLocaleUpperCase("es-MX");

/** Lista para el instructor: solo nombres, sin datos de contacto ni de pago. */
export async function attendanceSheet(list: AttendanceList, logo: Buffer) {
  const sessions = [...list.sessions].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  if (!sessions.length || !list.names.length) throw new Error("EMPTY_ATTENDANCE_LIST");
  const names = [...list.names].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
  const first = 3;
  const last = first + sessions.length - 1;
  const total = last + 1;
  const notes = total + 1;
  const width = Math.max(6, Math.min(12, Math.floor(60 / sessions.length)));

  const book = new ExcelJS.Workbook();
  book.creator = "ICIC Intelligence";
  const sheet = book.addWorksheet("Asistencia", {
    pageSetup: {
      paperSize: 1 as ExcelJS.PaperSize, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      horizontalCentered: true, printTitlesRow: "7:10",
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.2, footer: 0.3 },
    },
    headerFooter: { oddFooter: "Página &P de &N" },
    views: [{ state: "frozen", xSplit: 2, ySplit: 10, showGridLines: false }],
  });
  sheet.getColumn(1).width = 5;
  sheet.getColumn(2).width = 42;
  for (let c = first; c <= last; c++) sheet.getColumn(c).width = width;
  sheet.getColumn(total).width = 12;
  sheet.getColumn(notes).width = Math.max(24, 76 - width * sessions.length);

  // Encabezado: logotipo a la izquierda, curso al centro y sus datos debajo.
  const image = book.addImage({ buffer: logo as unknown as ExcelJS.Buffer, extension: "jpeg" });
  sheet.addImage(image, { tl: { col: 0.15, row: 0.15 }, ext: { width: 247, height: 100 }, editAs: "absolute" });
  const start = sessions[0].starts_at;
  const end = sessions[sessions.length - 1].starts_at;
  const day = { day: "numeric", month: "long", year: "numeric" } as const;
  const dates = dayKey(start) === dayKey(end) ? part(start, day)
    : new Intl.DateTimeFormat("es-MX", { timeZone: ZONE, ...day }).formatRange(new Date(start), new Date(end));
  const schedules = new Set(sessions.map(s => time(s.starts_at) + " a " + time(s.ends_at) + " h"));
  const hours = sessions.reduce((sum, s) => sum + (Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 3600000, 0);
  const heading = [
    [list.course, 20, true, RED, 40],
    ["Lista de asistencia, " + list.group, 13, true, INK, 20],
    [list.facilitatorRole + ": " + list.facilitator, 11, false, INK, 17],
    ["Fechas: " + dates + "    Horario: " + (schedules.size === 1 ? [...schedules][0] : "varía por sesión"), 11, false, INK, 17],
    ["Modalidad: " + list.modality + "    Lugar: " + list.location + "    Duración: "
      + new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 }).format(hours) + " horas    Inscritos: " + names.length, 11, false, INK, 17],
  ] as const;
  heading.forEach(([text, size, bold, color, height], index) => {
    const row = index + 1;
    sheet.mergeCells(row, first, row, notes);
    const cell = sheet.getCell(row, first);
    cell.value = text;
    cell.font = { name: "Calibri", size, bold, color: { argb: color } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true, shrinkToFit: false };
    sheet.getRow(row).height = height;
  });
  // Un título largo ocupa dos renglones en vez de cortarse.
  if (list.course.length > 55) sheet.getRow(1).height = 56;
  sheet.getRow(6).height = 10;

  const paint = (row: number, column: number, value: ExcelJS.CellValue, fill: string, color = "FFFFFFFF") => {
    const cell = sheet.getCell(row, column);
    if (value !== null) cell.value = value;
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: color } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = BOX;
  };
  for (const [column, label] of [[1, "N.º"], [2, "Nombre del participante"], [total, "Total de asistencias"], [notes, "Observaciones"]] as const) {
    for (let row = 7; row <= 10; row++) paint(row, column, row === 7 ? label : null, INK);
    sheet.mergeCells(7, column, 10, column);
  }
  const band = (row: number, key: (s: AttendanceList["sessions"][number]) => string | number, label: (index: number, group: number) => string, fill: string, color?: string) => {
    let group = 0;
    for (let i = 0; i < sessions.length;) {
      let next = i + 1;
      while (next < sessions.length && key(sessions[next]) === key(sessions[i])) next++;
      for (let c = i; c < next; c++) paint(row, first + c, c === i ? label(i, ++group) : null, fill, color);
      if (next - i > 1) sheet.mergeCells(row, first + i, row, first + next - 1);
      i = next;
    }
  };
  band(7, s => dayKey(s.starts_at).slice(0, 7), i => upper(part(sessions[i].starts_at, { month: sessions.length > 2 ? "long" : "short" })), RED);
  band(8, s => weekKey(s.starts_at), (_, group) => "Sem. " + group, "FFE7E9EC", INK);
  sessions.forEach((session, i) => {
    const key = dayKey(session.starts_at);
    const repeated = sessions.filter(s => dayKey(s.starts_at) === key).length > 1;
    const weekday = new Date(key + "T12:00:00Z").getUTCDay();
    paint(9, first + i, ["D", "L", "M", "M", "J", "V", "S"][weekday], "FFF4F5F7", INK);
    // Con dos sesiones el mismo día, la hora las distingue.
    paint(10, first + i, repeated ? Number(key.slice(8)) + "\n" + time(session.starts_at) : Number(key.slice(8)), "FFF4F5F7", INK);
    if (repeated) sheet.getRow(10).height = 32;
  });

  const top = 11;
  names.forEach((name, i) => {
    const row = top + i;
    sheet.getRow(row).height = 21;
    for (let c = 1; c <= notes; c++) {
      const cell = sheet.getCell(row, c);
      cell.border = BOX;
      cell.font = { name: "Calibri", size: 11, bold: c >= first && c <= total };
      cell.alignment = { vertical: "middle", horizontal: c === 2 || c === notes ? "left" : "center", wrapText: c === 2 };
      if (c >= first && c <= last) cell.dataValidation = {
        type: "list", allowBlank: true, formulae: ['"' + marks.map(m => m[0]).join(",") + '"'],
        showErrorMessage: true, errorTitle: "Asistencia", error: "Elige ✓, ✗, T o J.",
      };
    }
    sheet.getCell(row, 1).value = i + 1;
    sheet.getCell(row, 2).value = name;
    const range = sheet.getCell(row, first).address + ":" + sheet.getCell(row, last).address;
    sheet.getCell(row, total).value = {
      formula: `IF(COUNTA(${range})=0,"",COUNTIF(${range},"✓")+COUNTIF(${range},"T"))`, result: "",
    };
  });
  const bottom = top + names.length - 1;
  const origin = sheet.getCell(top, first).address;
  sheet.addConditionalFormatting({
    ref: origin + ":" + sheet.getCell(bottom, last).address,
    rules: marks.map(([mark, , fill, color], index) => ({
      type: "expression" as const, priority: index + 1, formulae: [`${origin}="${mark}"`],
      style: {
        fill: { type: "pattern" as const, pattern: "solid" as const, bgColor: { argb: fill } },
        font: { color: { argb: color } },
      },
    })),
  });
  sheet.getCell(bottom + 2, 2).value = marks.map(([mark, meaning]) => mark + " " + meaning).join("    ");
  sheet.getCell(bottom + 2, 2).font = { name: "Calibri", size: 10, color: { argb: INK } };
  sheet.getRow(bottom + 4).height = 26;
  sheet.getCell(bottom + 5, 2).value = "Nombre y firma del " + (list.facilitatorRole === "Ponentes" ? "ponente" : "instructor");
  sheet.getCell(bottom + 5, 2).font = { name: "Calibri", size: 10, color: { argb: INK } };
  sheet.getCell(bottom + 5, 2).alignment = { horizontal: "center" };
  sheet.getCell(bottom + 5, 2).border = { top: LINE };
  sheet.pageSetup.printArea = "A1:" + sheet.getCell(bottom + 5, notes).address;
  return Buffer.from(await book.xlsx.writeBuffer());
}

/** Nombre de archivo sin acentos ni símbolos. */
export const attendanceFileName = (course: string, group: string) =>
  "Asistencia-" + (course + "-" + group).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100) + ".xlsx";
