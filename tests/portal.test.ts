import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionDates, sessionHours } from "../src/modules/portal/schedule";
import { portalInterestSchema, portalRegistrationSchema, registrationErrors } from "../src/modules/portal/schema";
import { paymentConcept, paymentReference } from "../src/modules/portal/payment-concept";
import { readTrackingToken, trackingToken } from "../src/modules/portal/tracking-token";
test("portal: el concepto lleva participante y curso en 40 caracteres", () => {
  assert.equal(paymentConcept("José Núñez", "Tablaroca"), "JOSE NUNEZ TABLAROCA");
  for (const [name, course] of [
    ["María Fernanda de los Ángeles Hernández", "Integración de Expedientes y Propuestas Técnicas"],
    ["Ana Ruiz", "Formación de Auditores ISO 14001:2015"],
    ["Juan Carlos Hernández Domínguez", "Tablaroca"],
  ]) {
    const concept = paymentConcept(name, course);
    assert.ok(concept.length <= 40, concept);
    assert.match(concept, /^[A-Z0-9]+( [A-Z0-9]+)+$/);
  }
  assert.equal(paymentReference("ICIC-2026-00000123"), "0000123");
});
test("portal: el enlace de seguimiento rechaza ids, firmas y claves ajenas", () => {
  const id = "0a533ef6-ba64-4f34-8b64-a676a1322a0b";
  const token = trackingToken(id, "clave");
  assert.equal(readTrackingToken(token, "clave"), id);
  assert.equal(readTrackingToken(token, "otra"), null);
  assert.equal(readTrackingToken("1" + token.slice(1), "clave"), null);
  assert.equal(readTrackingToken(token.slice(0, -1), "clave"), null);
  assert.equal(readTrackingToken("ICIC-2026-00000001", "clave"), null);
});
const input = {
  request_id: "0a533ef6-ba64-4f34-8b64-a676a1322a0b",
  edition_id: "741a7d0c-8d6e-47aa-9a33-f5494fdbcc42",
  full_name: "Persona de prueba",
  email: "",
  phone_e164: "449 123 4567",
  notes: "",
  contact_intent: "on",
};
test("portal: exige contacto e intención de solicitar seguimiento", () => {
  assert.equal(
    portalInterestSchema.safeParse({ ...input, email: "", phone_e164: "" })
      .success,
    false,
  );
  assert.equal(
    portalInterestSchema.safeParse({ ...input, contact_intent: "" }).success,
    false,
  );
  assert.equal(
    portalInterestSchema.safeParse({ ...input, email: "mal@", phone_e164: "" })
      .success,
    false,
  );
  assert.equal(
    portalInterestSchema.safeParse({ ...input, phone_e164: "123" }).success,
    false,
  );
});
test("portal: normaliza contacto y no acepta identidad, curso, periodo, origen o importes enviados por cliente", () => {
  const value = portalInterestSchema.parse({
    ...input,
    email: "  PERSONA@EXAMPLE.INVALID ",
    person_id: input.request_id,
    period_month: "2028-01-01",
    course_id: input.request_id,
    source: "whatsapp",
    quoted_total: 0,
    allow_shared_contact: true,
  });
  assert.equal(value.email, "persona@example.invalid");
  assert.equal(value.phone_e164, "+524491234567");
  for (const key of [
    "person_id",
    "period_month",
    "course_id",
    "source",
    "quoted_total",
    "allow_shared_contact",
  ])
    assert.equal(key in value, false);
});

const registration = {
  ...input,
  price_id: input.request_id,
  expected: "2668",
  invoice: "true",
  method: "transferencia",
  billing_name: "",
  billing_rfc: "",
};
test("portal: la preinscripción valida factura, método y RFC", () => {
  const value = portalRegistrationSchema.parse({ ...registration, billing_rfc: "abc-010203 ab1" });
  assert.equal(value.expected, 2668);
  assert.equal(value.billing_rfc, "ABC010203AB1");
  for (const change of [
    { invoice: "" },
    { method: "tarjeta" },
    { price_id: "" },
    { billing_rfc: "ABC" },
    { email: "", phone_e164: "" },
  ])
    assert.equal(portalRegistrationSchema.safeParse({ ...registration, ...change }).success, false);
});
test("portal: sin costo pide celular y correo, con empresa opcional", () => {
  const value = { email: "", phone_e164: "", method: "", billing_name: "", billing_rfc: "" };
  assert.deepEqual(Object.keys(registrationErrors(value, "publico", 0)), ["phone_e164", "email"]);
  const complete = { ...value, email: "ana@example.invalid", phone_e164: "+524491234567" };
  assert.deepEqual(registrationErrors(complete, "publico", 0), {});
  assert.deepEqual(Object.keys(registrationErrors({ ...complete, billing_name: "3M" }, "publico", 0)), ["billing_name"]);
});
test("portal: exige empresa a afiliados y empresa con RFC para FECAP", () => {
  const contact = { email: "ana@example.invalid", phone_e164: "+524491234567" };
  const value = { ...contact, method: "transferencia", billing_name: "", billing_rfc: "" };
  assert.deepEqual(registrationErrors(value, "publico", 2300), {});
  assert.deepEqual(registrationErrors({ ...value, method: "" }, "publico", 0), {});
  assert.deepEqual(Object.keys(registrationErrors({ ...value, method: "" }, "estudiante", 1300)), ["method"]);
  assert.deepEqual(Object.keys(registrationErrors(value, "afiliado", 1800)), ["billing_name"]);
  assert.deepEqual(Object.keys(registrationErrors({ ...value, method: "fecap" }, "publico", 2300)), ["billing_name", "billing_rfc"]);
  assert.deepEqual(registrationErrors({ ...contact, method: "fecap", billing_name: "Empresa", billing_rfc: "ABC010203AB1" }, "publico", 2300), {});
});
test("portal: fechas y horario del curso en una frase", () => {
  const at = (day: string, hour = "22") => ({ starts_at: day + "T" + hour + ":00:00Z", ends_at: day + "T23:30:00Z" });
  assert.equal(sessionDates(["2027-01-25", "2027-01-26", "2027-01-27"].map(d => at(d))), "25 al 27 de enero de 2027");
  assert.equal(sessionDates(["2027-01-18", "2027-01-13", "2027-01-14"].map(d => at(d))), "13, 14 y 18 de enero de 2027");
  assert.equal(sessionDates(["2027-01-29", "2027-01-30", "2027-01-31", "2027-02-01"].map(d => at(d))), "29 de enero al 1 de febrero de 2027");
  assert.equal(sessionDates([at("2027-01-06")]), "6 de enero de 2027");
  assert.equal(sessionDates([]), "Por confirmar");
  assert.equal(sessionHours([at("2027-01-25"), at("2027-01-26")]), "16:00 a 17:30 h");
  assert.equal(sessionHours([at("2027-01-25"), at("2027-01-26", "21")]), "Varía según el día");
});
