import { portalBlock, portalState } from "../src/modules/editions/portal-visibility";
import { portalMonth } from "../src/modules/portal/portal-month";
import test from "node:test";
import assert from "node:assert/strict";
import { EditionService, EditionError } from "../src/modules/editions/service";
import type { EditionPayload } from "../src/modules/editions/types";
import { monthDate, periodLabel } from "../src/lib/period";
import { readFileSync } from "node:fs";
import { isFree, priceQuote } from "../src/modules/editions/pricing";
const id = "f0be5148-105e-4a85-b6ce-b105c93e7950";
const input = {
  course_id: id,
  label: "  Enero · Grupo 1  ",
  period_month: "2027-01",
  origin: "institucional",
  status: "borrador",
  start_date: "2027-01-10",
  end_date: "2027-01-20",
  modality: "presencial",
  location: "Aula de prueba",
  syllabus: "",
  min_participants: "5",
  capacity: "20",
  notes: "",
  public_base: "1000.50",
  public_tax: "0",
};
function fixture() {
  const writes: { id: string; revision: number; payload: EditionPayload }[] =
    [];
  return {
    writes,
    service: new EditionService({
      save: async (id, revision, payload) => {
        writes.push({ id, revision, payload });
        return id;
      },
    }),
  };
}
test("dos ediciones reutilizan la identidad del curso y conservan meses y precios distintos", async () => {
  const { service, writes } = fixture();
  await service.save(id, 0, input);
  await service.save("562072f1-902a-410b-9e06-0de40a92932d", 0, {
    ...input,
    label: "Febrero",
    period_month: "2027-02",
    start_date: "2027-02-01",
    end_date: "2027-02-20",
    public_base: "1500",
  });
  assert.equal(writes[0].payload.course_id, writes[1].payload.course_id);
  assert.equal(writes[0].payload.period_month, "2027-01-01");
  assert.equal(writes[1].payload.period_month, "2027-02-01");
  assert.equal(writes[0].payload.label, "Enero · Grupo 1");
  assert.notEqual(writes[0].payload.public_base, writes[1].payload.public_base);
});
test("fechas inválidas, periodo distinto al inicio, mínimos y precio inválidos no se guardan", async () => {
  for (const changes of [
    { start_date: "2027-02-30" },
    { period_month: "2027-13" },
    { start_date: "2027-02-01" },
    { end_date: "2027-01-01" },
    { min_participants: "0" },
    { public_base: "-10" },
    { public_base: "", public_tax: "50" },
    { status: "publicada" },
  ]) {
    const { service, writes } = fixture();
    await assert.rejects(
      () => service.save(id, 0, { ...input, ...changes }),
      EditionError,
    );
    assert.equal(writes.length, 0);
  }
});
test("edición histórica requiere fechas y revisión válida; el mes sin definir se conserva explícito", async () => {
  const { service, writes } = fixture();
  await assert.rejects(
    () => service.save(id, 0, { ...input, status: "finalizada", end_date: "" }),
    EditionError,
  );
  await assert.rejects(() => service.save(id, NaN, input), EditionError);
  assert.equal(writes.length, 0);
  assert.equal(monthDate(""), null);
  assert.throws(() => monthDate("2027-00"));
  assert.equal(periodLabel(null), "Sin periodo");
});
test("una tarifa final no admite impuesto fijo adicional", async () => {
  const { service, writes } = fixture();
  for (const type of ["afiliado", "estudiante", "publico"])
    await assert.rejects(
      () =>
        service.save(id, 0, {
          ...input,
          prices: [
            {
              price_type: type,
              base_amount: "1800",
              tax_amount: "288",
              tax_mode: "fixed",
              invoice_tax_rate: "0",
            },
          ],
        }),
      EditionError,
    );
  assert.equal(writes.length, 0);
});
test("el IVA acordado solo aumenta el precio público cuando solicita factura", () => {
  const price = {
    base_amount: "2300",
    tax_amount: "0",
    tax_mode: "invoice_optional" as const,
    invoice_tax_rate: "16",
  };
  assert.deepEqual(priceQuote(price, false), {
    base: 2300,
    tax: 0,
    total: 2300,
  });
  assert.deepEqual(priceQuote(price, true), {
    base: 2300,
    tax: 368,
    total: 2668,
  });
  for (const value of ["1800", "1300", "0"])
    assert.equal(
      priceQuote(
        {
          base_amount: value,
          tax_amount: "0",
          tax_mode: "fixed",
          invoice_tax_rate: "0",
        },
        true,
      ).total,
      Number(value),
    );
});
test("el programa de enero contiene las cinco actividades, 18 sesiones discontinuas y los mínimos acordados", async () => {
  const plan = JSON.parse(
    readFileSync("data/planning/january-2027.json", "utf8"),
  ) as { courses: { course: { title: string }; edition: EditionPayload }[] };
  assert.equal(plan.courses.length, 5);
  let hours = 0;
  for (const item of plan.courses) {
    const { service, writes } = fixture();
    await service.save(id, 0, { ...item.edition, period_month: "2027-01" });
    assert.equal(writes[0].payload.capacity, null);
    assert.equal(writes[0].payload.syllabus_delivery, "individual");
    assert.equal(
      writes[0].payload.min_participants,
      item.edition.activity_type === "charla" ? 10 : 5,
    );
    for (const session of item.edition.sessions ?? [])
      hours +=
        (Date.parse(session.ends_local + "Z") -
          Date.parse(session.starts_local + "Z")) /
        3600000;
  }
  assert.equal(
    plan.courses.reduce((n, c) => n + (c.edition.sessions?.length ?? 0), 0),
    18,
  );
  assert.equal(hours, 70);
  const tablaroca = plan.courses.find((c) => c.course.title === "Tablaroca")!;
  assert.deepEqual(
    tablaroca.edition.sessions?.map((s) => s.starts_local.slice(8, 10)),
    ["14", "15", "18", "19", "20"],
  );
  const expediente = plan.courses.find((c) =>
    c.course.title.startsWith("Integración"),
  )!;
  assert.deepEqual(
    expediente.edition.sessions?.map((s) => s.starts_local.slice(8, 10)),
    ["18", "20", "22", "25", "26"],
  );
});
test("rechaza sesiones superpuestas e IVA condicional en tarifas distintas de público", async () => {
  const { service, writes } = fixture();
  const sessions = [
    { id, starts_local: "2027-01-10T16:00", ends_local: "2027-01-10T20:00" },
    {
      id: "562072f1-902a-410b-9e06-0de40a92932d",
      starts_local: "2027-01-10T18:00",
      ends_local: "2027-01-10T21:00",
    },
  ];
  await assert.rejects(
    () => service.save(id, 0, { ...input, sessions }),
    EditionError,
  );
  await assert.rejects(
    () =>
      service.save(id, 0, {
        ...input,
        prices: [
          {
            price_type: "afiliado",
            base_amount: "1800",
            tax_amount: "0",
            tax_mode: "invoice_optional",
            invoice_tax_rate: "16",
          },
        ],
      }),
    EditionError,
  );
  assert.equal(writes.length, 0);
});

import {
  generateSessionDrafts,
  appendGeneratedSessions,
  type SessionGeneration,
} from "../src/modules/editions/session-generator";
const generation: SessionGeneration = {
  mode: "range",
  period: "2027-01",
  from: "2027-01-18",
  to: "2027-01-22",
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  dates: [],
  startTime: "16:00",
  endTime: "20:00",
};
test("generador: rango inclusivo, días hábiles y fechas salteadas conservan el horario local", () => {
  const range = generateSessionDrafts(generation);
  assert.equal(range.length, 5);
  assert.equal(range[0].starts_local, "2027-01-18T16:00");
  assert.equal(range[4].ends_local, "2027-01-22T20:00");
  const selected = generateSessionDrafts({
    ...generation,
    mode: "dates",
    dates: [
      "2027-01-20",
      "2027-01-14",
      "2027-01-15",
      "2027-01-18",
      "2027-01-19",
      "2027-01-14",
    ],
    startTime: "16:30",
    endTime: "20:30",
  });
  assert.deepEqual(
    selected.map((s) => s.starts_local.slice(8, 10)),
    ["14", "15", "18", "19", "20"],
  );
  assert.ok(
    selected.every(
      (s) =>
        s.starts_local.endsWith("T16:30") && s.ends_local.endsWith("T20:30"),
    ),
  );
  assert.equal(
    generateSessionDrafts({
      ...generation,
      from: "2027-01-14",
      to: "2027-01-20",
      weekdays: [1, 2, 3, 4, 5],
    }).length,
    5,
  );
  assert.equal(
    generateSessionDrafts({
      ...generation,
      from: "2027-01-31",
      to: "2027-02-01",
    }).length,
    2,
  );
});
test("generador: rechaza fechas irreales, horarios invertidos, periodos incompatibles y lotes excesivos", () => {
  for (const changes of [
    { from: "2027-02-30" },
    { to: "2027-01-17" },
    { endTime: "15:00" },
    { endTime: "16:00" },
    { startTime: "25:00" },
    { weekdays: [] },
    { period: "2027-02" },
    { to: "2028-01-23" },
    { to: "2027-06-01" },
    { mode: "dates", dates: [] },
    { mode: "dates", dates: ["2027-01-32"] },
  ])
    assert.throws(() =>
      generateSessionDrafts({ ...generation, ...changes } as SessionGeneration),
    );
  assert.equal(
    generateSessionDrafts({
      ...generation,
      period: "2028-02",
      from: "2028-02-28",
      to: "2028-02-29",
    }).length,
    2,
  );
});
test("generador: añade sin duplicar ni sustituir identidades y aborta traslapes sin generar IDs", () => {
  const drafts = generateSessionDrafts(generation);
  const existing = [{ ...drafts[0], id }];
  let ids = 0;
  const merged = appendGeneratedSessions(
    existing,
    drafts,
    () => "generated-" + ++ids,
  );
  assert.equal(merged.added, 4);
  assert.equal(merged.skipped, 1);
  assert.deepEqual(merged.sessions[0], existing[0]);
  assert.equal(
    appendGeneratedSessions(merged.sessions, drafts, () => {
      throw Error("no crear ID");
    }).added,
    0,
  );
  assert.throws(
    () =>
      appendGeneratedSessions(
        existing,
        [{ starts_local: "2027-01-18T19:00", ends_local: "2027-01-18T21:00" }],
        () => {
          throw Error("no crear ID");
        },
      ),
    /traslapa/,
  );
  assert.throws(
    () =>
      appendGeneratedSessions(
        [{ id, starts_local: "", ends_local: "" }],
        drafts,
        () => "",
      ),
    /incompletas/,
  );
  assert.throws(
    () =>
      appendGeneratedSessions(
        Array.from({ length: 100 }, (_, i) => ({
          ...existing[0],
          id: String(i),
        })),
        drafts,
        () => "",
      ),
    /100/,
  );
  assert.equal(ids, 4);
});

import {
  EditionDeletionError,
  EditionDeletionService,
  type EditionDeletionRepository,
} from "../src/modules/editions/deletion";

test("borrado de edición: rechaza confirmaciones incompletas sin invocar el repositorio", async () => {
  let calls = 0;
  const repository: EditionDeletionRepository = {
    async review() {
      throw Error("no debe consultar");
    },
    async remove(editionId) {
      calls++;
      return editionId;
    },
  };
  const service = new EditionDeletionService(repository);

  for (const raw of [
    { id, revision: "a".repeat(32), confirmation: "ELIMINAR", acknowledged: false },
    { id, revision: "a".repeat(32), confirmation: "eliminar", acknowledged: true },
    { id, revision: "mal", confirmation: "ELIMINAR", acknowledged: true },
    { id: "mal", revision: "a".repeat(32), confirmation: "ELIMINAR", acknowledged: true },
    { id, revision: "a".repeat(32), confirmation: "ELIMINAR", acknowledged: true, extra: true },
  ]) {
    assert.throws(
      () => service.remove(raw),
      (error: unknown) =>
        error instanceof EditionDeletionError && error.code === "confirmation",
    );
  }
  assert.equal(calls, 0);
  assert.throws(
    () => service.review("no-es-uuid"),
    (error: unknown) =>
      error instanceof EditionDeletionError && error.code === "not_found",
  );
});

test("borrado de edición: transmite el ID exacto y preserva conflictos y bloqueos", async () => {
  let received: unknown;
  const repository: EditionDeletionRepository = {
    async review() {
      throw Error("no se usa");
    },
    async remove(...args) {
      received = args;
      return args[0];
    },
  };
  const service = new EditionDeletionService(repository);
  const raw = {
    id,
    revision: "b".repeat(32),
    confirmation: "ELIMINAR",
    acknowledged: true,
  };
  assert.equal(await service.remove(raw), id);
  assert.deepEqual(received, [id, raw.revision, "ELIMINAR"]);

  for (const code of ["conflict", "blocked", "status", "not_found"] as const) {
    repository.remove = async () => {
      throw new EditionDeletionError(code, "Se requiere revisar de nuevo.");
    };
    await assert.rejects(
      service.remove(raw),
      (error: unknown) =>
        error instanceof EditionDeletionError && error.code === code,
    );
  }
});

test("enero adicional: cuatro actividades, 16 sesiones, 67 horas y precios acordados", async () => {
  const plan = JSON.parse(
    readFileSync("data/planning/january-2027-additional.json", "utf8"),
  ) as {
    courses: {
      course: { id: string; title: string };
      edition_id: string;
      edition: EditionPayload;
    }[];
  };
  assert.equal(plan.courses.length, 4);
  let hours = 0;
  const expected = [
    ["1800", "2300", "1300"],
    ["3900", "5265", "4582.50"],
    ["0", "0", "0"],
    ["2000", "2600", "1800"],
  ];
  for (const [index, item] of plan.courses.entries()) {
    const { service, writes } = fixture();
    await service.save(item.edition_id, 0, {
      ...item.edition,
      period_month: "2027-01",
    });
    const payload = writes[0].payload;
    assert.equal(payload.course_id, item.course.id);
    assert.deepEqual(
      payload.prices?.map((p) => p.base_amount),
      expected[index],
    );
    assert.equal(
      payload.min_participants,
      item.edition.activity_type === "charla" ? 10 : 5,
    );
    assert.equal(payload.capacity, null);
    assert.equal(payload.facilitator_status, "pendiente");
    assert.equal(payload.location_confirmed, false);
    for (const session of payload.sessions ?? [])
      hours +=
        (Date.parse(session.ends_local + "Z") -
          Date.parse(session.starts_local + "Z")) /
        3600000;
  }
  assert.equal(
    plan.courses.reduce((n, c) => n + (c.edition.sessions?.length ?? 0), 0),
    16,
  );
  assert.equal(hours, 67);
  const civil = plan.courses.find((c) =>
    c.course.title.includes("Civil"),
  )!.edition;
  assert.equal(civil.modality, "virtual");
  assert.ok(
    civil.sessions?.every(
      (s) =>
        s.starts_local.endsWith("T09:00") && s.ends_local.endsWith("T14:00"),
    ),
  );
  assert.equal(priceQuote(civil.prices![1], true).total, 6107.4);
  const charla = plan.courses.find(
    (c) => c.edition.activity_type === "charla",
  )!.edition;
  assert.ok(charla.prices?.every((p) => priceQuote(p, true).total === 0));
  const sql = readFileSync(
    "supabase/planning/202701_additional_four_dev.sql",
    "utf8",
  );
  assert.deepEqual(
    JSON.parse(sql.match(/\$plan\$([\s\S]*?)\$plan\$::jsonb/)![1]),
    JSON.parse(
      readFileSync("data/planning/january-2027-additional.json", "utf8"),
    ),
  );
});

import { personHours } from "../src/modules/dashboard/person-hours";

test("horas-hombre: cinco personas por cinco sesiones de cuatro horas", () => {
  const sessions = Array.from({length:5}, (_,i) => ({
    starts_at: "2027-01-0"+(i+1)+"T15:00:00Z",
    ends_at: "2027-01-0"+(i+1)+"T19:00:00Z",
  }));
  const group = {period:"2027-01-01", confirmed:5, sessions};
  const { totals, missing } = personHours([group, {...group,confirmed:0},
    {...group,period:"2027-02-01",confirmed:2}, {...group,sessions:[]}]);
  assert.equal(totals.length,12);
  assert.deepEqual(totals.slice(0,3),[100,40,0]);
  assert.equal(missing,1);
});
test("portal: solo muestra grupos públicos, abiertos, con curso activo, mes y tarifas", () => {
  const edition = {
    portal_interest_enabled: true, visibility: "publica", status: "borrador", period_month: "2027-01-01", course_active: true,
    prices: [{ id: "1", edition_id: "1", price_type: "publico", base_amount: 0, tax_amount: 0, currency: "MXN", tax_mode: "fixed" as const, invoice_tax_rate: 0 }],
  };
  assert.equal(portalBlock(edition), null);
  for (const change of [{ visibility: "privada" }, { status: "cancelada" }, { period_month: null }, { course_active: false }, { prices: [] }]) {
    assert.ok(portalBlock({ ...edition, ...change }));
    assert.equal(portalState({ ...edition, ...change }, false, "2027-01"), "oculto");
  }
  assert.equal(portalState(edition, true, "2027-01"), "visible");
  assert.equal(portalState(edition, false, "2026-12"), "programado");
  assert.equal(portalState(edition, false, "2027-02"), "pasado");
  assert.equal(portalState({ ...edition, portal_interest_enabled: false }, false, "2027-01"), "oculto");
});
test("portal: muestra enero, cambia a febrero al terminar y salta meses sin grupos", () => {
  const periods = ["2027-02-01", "2027-01-01", "2027-04-01"];
  assert.equal(portalMonth(periods, "2026-12"), "2027-01");
  assert.equal(portalMonth(periods, "2027-01"), "2027-01");
  assert.equal(portalMonth(periods, "2027-02"), "2027-02");
  assert.equal(portalMonth(periods, "2027-03"), "2027-04");
  assert.equal(portalMonth(periods, "2027-05"), null);
});
test("solo es gratuita la actividad sin costo en todas sus tarifas, con o sin factura", () => {
  const price = (base_amount: number, tax_amount = 0, tax_mode = "fixed") => ({ base_amount, tax_amount, tax_mode });
  assert.equal(isFree([price(0), price(0, 0, "invoice_optional")]), true);
  assert.equal(isFree([price(0), price(500)]), false);
  assert.equal(isFree([price(0, 80)]), false);
  assert.equal(isFree([]), false);
});
