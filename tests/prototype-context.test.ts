import test from "node:test";
import assert from "node:assert/strict";
import {
  getPrototypeSettings,
  PrototypeAccessError,
  type PrototypeEnvironment,
} from "../src/lib/prototype/data-policy";

const ref = "a".repeat(20);
const env: PrototypeEnvironment = {
  NODE_ENV: "development",
  ICIC_DATA_ENV: "development",
  ICIC_SUPABASE_DEV_PROJECT_REF: ref,
  NEXT_PUBLIC_SUPABASE_URL: "https://" + ref + ".supabase.co",
  SUPABASE_SECRET_KEY: "test-only-key",
};
function headers(host = "127.0.0.1:3000", origin?: string, forwarded?: string) {
  const value = new Headers({ host });
  if (origin !== undefined) value.set("origin", origin);
  if (forwarded !== undefined) value.set("x-forwarded-host", forwarded);
  return value;
}
test("lecturas y escrituras requieren DEV confirmado y loopback", () => {
  for (const host of ["localhost:3000", "127.0.0.1:3000", "[::1]:3000"]) {
    assert.equal(getPrototypeSettings(env, headers(host)).projectRef, ref);
    assert.equal(
      getPrototypeSettings(env, headers(host, "http://" + host), true)
        .projectRef,
      ref,
    );
  }
});
test("hosts externos y hosts reenviados externos se rechazan", () => {
  for (const host of [
    "example.com:3000",
    "localhost.example.com",
    "192.168.1.2:3000",
    "localhost@evil.example",
  ])
    assert.throws(
      () => getPrototypeSettings(env, headers(host)),
      PrototypeAccessError,
    );
  assert.throws(
    () =>
      getPrototypeSettings(
        env,
        headers("localhost:3000", undefined, "evil.example"),
      ),
    PrototypeAccessError,
  );
  assert.throws(
    () =>
      getPrototypeSettings(
        env,
        headers("localhost:3000", undefined, "localhost, evil.example"),
      ),
    PrototypeAccessError,
  );
});
test("producción bloquea datos por defecto incluso con Host local", () => {
  assert.throws(
    () => getPrototypeSettings({ ...env, NODE_ENV: "production" }, headers()),
    PrototypeAccessError,
  );
  assert.equal(
    getPrototypeSettings(
      { ...env, NODE_ENV: "production", ICIC_LOCAL_PROTOTYPE: "true" },
      headers(),
    ).projectRef,
    ref,
  );
});
test("destino no confirmado o proyecto diferente fallan cerrados", () => {
  for (const patch of [
    { ICIC_DATA_ENV: undefined },
    { ICIC_DATA_ENV: "production" },
    { ICIC_SUPABASE_DEV_PROJECT_REF: undefined },
    { NEXT_PUBLIC_SUPABASE_URL: "https://" + "b".repeat(20) + ".supabase.co" },
    { SUPABASE_SECRET_KEY: undefined },
    { NEXT_PUBLIC_SUPABASE_URL: "http://" + ref + ".supabase.co" },
    {
      NEXT_PUBLIC_SUPABASE_URL: "https://" + ref + ".supabase.co.evil.example",
    },
  ])
    assert.throws(
      () => getPrototypeSettings({ ...env, ...patch }, headers()),
      PrototypeAccessError,
    );
});
test("mutaciones exigen Origin local coincidente y rechazan orígenes ajenos", () => {
  for (const origin of [
    undefined,
    "null",
    "https://evil.example",
    "http://localhost:3000/path",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
  ])
    assert.throws(
      () => getPrototypeSettings(env, headers("localhost:3000", origin), true),
      PrototypeAccessError,
    );
});
test("los fallos de contexto nunca exponen credenciales", () => {
  assert.throws(
    () =>
      getPrototypeSettings({ ...env, ICIC_DATA_ENV: "production" }, headers()),
    (error: unknown) =>
      error instanceof PrototypeAccessError &&
      !error.message.includes(env.SUPABASE_SECRET_KEY!),
  );
});
