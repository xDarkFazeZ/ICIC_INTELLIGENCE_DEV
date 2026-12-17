import { test } from "node:test";
import assert from "node:assert/strict";
import { portalInterestSchema } from "../src/modules/portal/schema";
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
