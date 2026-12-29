import test from "node:test";
import assert from "node:assert/strict";
import {
  InterestService,
  InterestError,
  normalizePhone,
} from "../src/modules/interests/service";
import type { CapturePayload } from "../src/modules/interests/types";
import type { InterestWriter } from "../src/modules/interests/service";
import {
  parseInterestQuery,
  interestListHref,
} from "../src/modules/interests/list-query";
import { editionChoices, sessionSchedule } from "../src/modules/interests/edition-choice";
import { namePatterns, personHints, rankPeople } from "../src/modules/interests/person-search";
const request = "3987dc03-7222-47f4-8902-cf091b5c6486";
const person = "4a0ef38c-4cd6-42bb-91b7-eef592149bbc";
const input = {
  person_id: "",
  full_name: "  PRUEBA Persona  ",
  email: "  PRUEBA@example.invalid ",
  phone_e164: "449 000 0000",
  profession: "",
  employment: "",
  allow_shared_contact: false,
  course_id: "",
  requested_topic: "  Tablaroca  ",
  preferred_schedule: "Sábados",
  preferred_level: "Básico",
  source: "presencial",
  notes: "Dato ficticio",
};
function fixture() {
  const writes: CapturePayload[] = [];
  const links: string[][] = [];
  const repository: InterestWriter = {
    setPeriod: async () => {},
    capture: async (_id, payload) => {
      writes.push(payload);
      return { interest_id: request, reused: false };
    },
    link: async (i, c) => {
      links.push([i, c]);
    },
  };
  return { service: new InterestService(repository), writes, links };
}
test("registra un tema fuera del catálogo sin crear curso y normaliza contacto", async () => {
  const { service, writes } = fixture();
  await service.capture(request, input);
  assert.equal(writes[0].course_id, "");
  assert.equal(writes[0].requested_topic, "Tablaroca");
  assert.equal(writes[0].email, "prueba@example.invalid");
  assert.equal(writes[0].phone_e164, "+524490000000");
});
test("rechaza captura sin persona identificable, contacto o tema", async () => {
  for (const changes of [
    { full_name: "" },
    { email: "", phone_e164: "" },
    { requested_topic: "" },
    { phone_e164: "123" },
    { source: "portal" },
    { course_id: "falso" },
  ]) {
    const { service, writes } = fixture();
    await assert.rejects(
      () => service.capture(request, { ...input, ...changes }),
      InterestError,
    );
    assert.equal(writes.length, 0);
  }
});
test("una persona existente se elige por id y su perfil no se sobrescribe", async () => {
  const { service, writes } = fixture();
  await service.capture(request, { ...input, person_id: person });
  assert.equal(writes[0].person_id, person);
  assert.equal(writes[0].full_name, "");
  assert.equal(writes[0].email, "");
});
test("un curso del catálogo admite interés sin tema libre", async () => {
  const { service, writes } = fixture();
  await service.capture(request, {
    ...input,
    course_id: person,
    requested_topic: "",
  });
  assert.equal(writes[0].course_id, person);
});
test("requiere clave de captura y UUID de curso válidos antes de escribir", async () => {
  const { service, writes, links } = fixture();
  await assert.rejects(() => service.capture("", input), InterestError);
  await assert.rejects(() => service.link(person, ""), InterestError);
  assert.equal(writes.length, 0);
  assert.equal(links.length, 0);
});
test("normaliza teléfonos mexicanos y conserva el código internacional explícito", () => {
  assert.equal(normalizePhone("(449) 000-0000"), "+524490000000");
  assert.equal(normalizePhone("+1 (202) 555-0100"), "+12025550100");
});
test("el mes solicitado no se infiere de la fecha de captura y se transmite a la transacción", async () => {
  const { service, writes } = fixture();
  await service.capture(request, { ...input, period_month: "2027-02" });
  await service.capture(person, input);
  assert.equal(writes[0].period_month, "2027-02-01");
  assert.equal(writes[1].period_month, "");
  await assert.rejects(
    () => service.capture(request, { ...input, period_month: "2027-13" }),
    InterestError,
  );
});
test("el periodo y la edición se conservan en filtros y paginación sin mezclar meses", () => {
  const query = parseInterestQuery({
    curso_id: request,
    periodo: "2027-02",
    edicion: person,
    abiertas: "1",
  });
  assert.equal(
    new URL(interestListHref(query, 2), "http://localhost").searchParams.get(
      "periodo",
    ),
    "2027-02",
  );
  assert.equal(
    parseInterestQuery({ periodo: "sin-periodo" }).period,
    "sin-periodo",
  );
  assert.throws(
    () => parseInterestQuery({ periodo: "2027-13" }),
    InterestError,
  );
});
test("los enlaces de interesados conservan curso, persona y solicitudes abiertas al paginar", () => {
  const query = parseInterestQuery({
    curso_id: request,
    persona: person,
    abiertas: "1",
    pagina: "2",
  });
  const href = interestListHref(query, 3);
  const params = new URL(href, "http://127.0.0.1:3000").searchParams;
  assert.deepEqual(parseInterestQuery(Object.fromEntries(params)), {
    ...query,
    page: 3,
  });
});
test("los filtros por tema conservan texto y solo muestran solicitudes abiertas fuera de catálogo", () => {
  const query = parseInterestQuery({ tema: "  Yeso & acabados  " });
  assert.equal(query.topic, "Yeso & acabados");
  assert.equal(query.outside, true);
  assert.equal(query.openOnly, true);
  assert.equal(
    new URL(interestListHref(query), "http://127.0.0.1:3000").searchParams.get(
      "tema",
    ),
    "Yeso & acabados",
  );
  assert.throws(() => parseInterestQuery({ curso_id: "falso" }), InterestError);
  assert.throws(
    () => parseInterestQuery({ curso_id: request, tema: "Tablaroca" }),
    InterestError,
  );
});
const session = (edition_id: string, day: string, from = "22:00", hours = 4) => {
  const start = new Date(day + "T" + from + ":00Z");
  return {
    edition_id,
    starts_at: start.toISOString(),
    ends_at: new Date(start.getTime() + hours * 3600000).toISOString(),
  };
};
test("el horario del grupo sale de sus sesiones en hora de México", () => {
  const week = ["04", "05", "06", "07", "08"].map((d) => session("a", "2027-01-" + d));
  assert.equal(sessionSchedule(week), "lunes a viernes, 16:00 a 20:00");
  assert.equal(
    sessionSchedule([
      session("a", "2027-01-09", "15:00", 5),
      session("a", "2027-01-10", "15:00", 4),
    ]),
    "sábado, 09:00 a 14:00; domingo, 09:00 a 13:00",
  );
  assert.equal(sessionSchedule([]), "");
});
test("solo se ofrecen grupos con mes que todavía no terminan, del más próximo al más lejano", () => {
  const edition = (id: string, period_month: string | null, start: string | null, end: string | null) => ({
    id, course_id: person, label: id, period_month, start_date: start, end_date: end,
  });
  const choices = editionChoices(
    [
      edition("febrero", "2027-02-01", null, null),
      edition("tarde", "2027-01-01", "2027-01-18", "2027-01-22"),
      edition("temprano", "2027-01-01", "2027-01-04", "2027-01-08"),
      edition("terminado", "2026-12-01", "2026-12-07", "2026-12-11"),
      edition("sin mes", null, "2027-03-01", "2027-03-02"),
    ],
    [session("temprano", "2027-01-04"), session("temprano", "2027-01-08")],
    "2026-12-29",
  );
  assert.deepEqual(choices.map((c) => c.id), ["temprano", "tarde", "febrero"]);
  assert.equal(choices[0].month, "2027-01");
  assert.match(choices[0].dates, /4.8 de enero de 2027/);
  assert.equal(choices[0].schedule, "lunes y viernes, 16:00 a 20:00");
  assert.equal(choices[2].dates, "");
});
test("la búsqueda de personas ignora acentos, mayúsculas y orden", () => {
  const match = (query: string, name: string) =>
    namePatterns(query).every((p) => new RegExp(p, "i").test(name));
  assert.ok(match("gamez jose", "JOSÉ GÁMEZ PEÑA"));
  assert.ok(match("Peña", "Jose Gamez Pena"));
  assert.ok(!match("gamez luis", "José Gámez"));
  assert.deepEqual(namePatterns("(.*"), []);
});
test("no se sugieren personas con datos demasiado cortos y va primero quien coincide en más", () => {
  assert.deepEqual(personHints({ name: "Jo", email: "a@b", phone: "44918" }), { name: "", email: "", phone: "" });
  assert.equal(personHints({ name: "", email: "", phone: "(449) 189-31" }).phone, "44918931");
  const p = (id: string) => ({
    id, full_name: id, email: null, phone_e164: null, profession: null, employment: null, created_at: "",
  });
  assert.deepEqual(rankPeople([[p("a")], [p("b")], [p("c"), p("b")]]).map((x) => x.id), ["b", "a", "c"]);
});
