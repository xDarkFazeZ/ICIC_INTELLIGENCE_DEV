import test from "node:test";
import sharp from "sharp";
import { encodeCourseImage } from "../src/modules/courses/services/encode-image";
import {
  ownsImage,
  imageAltSchema,
} from "../src/modules/courses/schemas/image";
import assert from "node:assert/strict";

test("portada vinculada al UUID del curso y texto accesible", () => {
  const id = crypto.randomUUID(),
    path = id + "/" + crypto.randomUUID() + ".webp";
  assert.ok(ownsImage(id, path));
  assert.ok(!ownsImage(crypto.randomUUID(), path));
  assert.ok(!ownsImage(id, path + "?x"));
  assert.ok(!ownsImage(id, id + "/../" + path));
  assert.ok(!imageAltSchema.safeParse(" ").success);
  assert.ok(!imageAltSchema.safeParse("a".repeat(181)).success);
});
test("portada WebP de 800 × 450 sin metadatos privados y hasta 150 KiB", async () => {
  const src = await sharp("public/portal/construccion.webp")
    .resize(800, 450)
    .webp({ quality: 96 })
    .toBuffer();
  const encoded = await encodeCourseImage(
    new File([new Uint8Array(src)], "cover.webp", { type: "image/webp" }),
  );
  const meta = await sharp(encoded).metadata();
  assert.deepEqual(
    [meta.format, meta.width, meta.height, meta.exif],
    ["webp", 800, 450, undefined],
  );
  assert.ok(encoded.length <= 150 * 1024);
});
test("rechaza WebP corrupto y dimensiones incorrectas", async () => {
  const small = await sharp("public/portal/hero.webp")
    .resize(80)
    .webp()
    .toBuffer();
  for (const bytes of [new Uint8Array(small), new Uint8Array([1, 2])]) {
    await assert.rejects(
      encodeCourseImage(
        new File([bytes], "cover.webp", { type: "image/webp" }),
      ),
    );
  }
});
import {
  CourseService,
  courseRevision,
} from "../src/modules/courses/services/course-service";
import { CourseError } from "../src/modules/courses/errors";
import { suggestCourseSlug } from "../src/modules/courses/schemas/course";
import {
  courseListQuery,
  courseListHref,
} from "../src/modules/courses/services/list-query";
import type {
  CourseInput,
  CourseRecord,
  CourseRepository,
} from "../src/modules/courses/types";

const id = "d6773963-9233-49e5-aa20-b179834ccbc9";
const input: CourseInput = {
  title: "  PRUEBA · AutoCAD básico  ",
  slug: "  prueba-autocad  ",
  category: "  Software ",
  level: "Básico",
  description: "",
  syllabus: "",
  active: true,
};
function fixture(): CourseRecord {
  return {
    id,
    title: "PRUEBA · Curso original",
    slug: "prueba-original",
    category: null,
    level: null,
    description: null,
    syllabus: null,
    active: true,
    created_at: "2026-12-11T12:00:00Z",
  };
}
function repository() {
  let record: CourseRecord | null = fixture();
  const calls = { reads: 0, creates: 0, updates: 0 };
  let conflict = false;
  const repo: CourseRepository = {
    async list(query) {
      return {
        records: record ? [{ ...record }] : [],
        total: record ? 1 : 0,
        page: query.page,
        pageSize: query.pageSize,
      };
    },
    async findById() {
      calls.reads++;
      return record ? { ...record } : null;
    },
    async create(value) {
      calls.creates++;
      record = { ...value, id, created_at: "2026-12-11T12:00:00Z" };
      return { ...record };
    },
    async update(recordId, value, expected) {
      calls.updates++;
      if (
        conflict ||
        !record ||
        recordId !== record.id ||
        courseRevision(record) !== courseRevision(expected)
      )
        return null;
      record = { ...record, ...value };
      return { ...record };
    },
  };
  return {
    repo,
    calls,
    setRecord(value: CourseRecord | null) {
      record = value;
    },
    getRecord() {
      return record;
    },
    race() {
      conflict = true;
    },
  };
}
test("alta normaliza texto y opcionales antes de persistir", async () => {
  const db = repository();
  const saved = await new CourseService(db.repo).create(input);
  assert.equal(saved.title, "PRUEBA · AutoCAD básico");
  assert.equal(saved.slug, "prueba-autocad");
  assert.equal(saved.category, "Software");
  assert.equal(saved.description, null);
  assert.equal(saved.syllabus, null);
  assert.equal(db.calls.creates, 1);
});
test("datos inválidos y campos ajenos no alcanzan la escritura", async () => {
  const db = repository();
  const service = new CourseService(db.repo);
  for (const payload of [
    { ...input, title: "  " },
    { ...input, slug: "con espacios" },
    { ...input, active: "false" },
    { ...input, id: "otro" },
    { ...input, description: "x".repeat(3001) },
  ]) {
    await assert.rejects(
      async () => service.create(payload),
      (error: unknown) =>
        error instanceof CourseError && error.code === "validation",
    );
  }
  assert.equal(db.calls.creates, 0);
});
test("edición guarda activo=false sin cambiar identidad ni fecha de alta", async () => {
  const db = repository();
  const before = db.getRecord()!;
  const saved = await new CourseService(db.repo).update(
    id,
    courseRevision(before),
    { ...input, active: false },
  );
  assert.equal(saved.active, false);
  assert.equal(saved.id, before.id);
  assert.equal(saved.created_at, before.created_at);
  assert.equal(db.calls.updates, 1);
});
test("una edición desactualizada se rechaza sin sobrescribir", async () => {
  const db = repository();
  const version = courseRevision(db.getRecord()!);
  db.setRecord({ ...db.getRecord()!, title: "Cambió en otra ventana" });
  await assert.rejects(
    () => new CourseService(db.repo).update(id, version, input),
    (error: unknown) =>
      error instanceof CourseError && error.code === "conflict",
  );
  assert.equal(db.calls.updates, 0);
  assert.equal(db.getRecord()!.title, "Cambió en otra ventana");
});
test("un cambio entre consulta y update condicional también se informa como conflicto", async () => {
  const db = repository();
  const before = db.getRecord()!;
  db.race();
  await assert.rejects(
    () => new CourseService(db.repo).update(id, courseRevision(before), input),
    (error: unknown) =>
      error instanceof CourseError && error.code === "conflict",
  );
  assert.deepEqual(db.getRecord(), before);
});
test("identificador inválido y curso inexistente no producen actualizaciones", async () => {
  const db = repository();
  const service = new CourseService(db.repo);
  await assert.rejects(
    () => service.get("no-es-uuid"),
    (error: unknown) =>
      error instanceof CourseError && error.code === "not_found",
  );
  assert.equal(db.calls.reads, 0);
  db.setRecord(null);
  await assert.rejects(
    () => service.get(id),
    (error: unknown) =>
      error instanceof CourseError && error.code === "not_found",
  );
  assert.equal(db.calls.updates, 0);
});
test("errores de identificador duplicado preservan el mensaje por campo", async () => {
  const db = repository();
  db.repo.create = async () => {
    throw new CourseError("duplicate_slug", "Duplicado", {
      slug: "Identificador ocupado",
    });
  };
  await assert.rejects(
    async () => new CourseService(db.repo).create(input),
    (error: unknown) =>
      error instanceof CourseError &&
      error.code === "duplicate_slug" &&
      error.fieldErrors?.slug === "Identificador ocupado",
  );
});
test("la propuesta de slug normaliza acentos sin inventar otro identificador al guardar", () => {
  assert.equal(
    suggestCourseSlug("  PRUEBA · Diseño y construcción  "),
    "prueba-diseno-y-construccion",
  );
});
test("filtros y paginación acotan entradas y codifican enlaces", () => {
  const query = courseListQuery({
    q: "  Curso & diseño  ",
    estado: "inactive",
    page: "2",
  });
  assert.equal(query.q, "Curso & diseño");
  assert.equal(query.page, 2);
  assert.equal(query.status, "inactive");
  assert.equal(
    courseListHref(query, 3),
    "/admin/cursos?q=Curso+%26+dise%C3%B1o&estado=inactive&page=3",
  );
  for (const page of ["-1", "2.5", "no-numero", "Infinity"])
    assert.equal(courseListQuery({ page }).page, 1);
  assert.equal(courseListQuery({ q: "x".repeat(200) }).q.length, 80);
});

import {
  CourseDeletionService,
  CourseDeletionError,
  type CourseDeletionRepository,
} from "../src/modules/courses/deletion";

test("borrado: UUID, revisión y confirmación incompletos no alcanzan la escritura", async () => {
  let calls = 0;
  const repo: CourseDeletionRepository = {
    async review() {
      throw Error("no debe consultar");
    },
    async remove(courseId) {
      calls++;
      return courseId;
    },
  };
  const service = new CourseDeletionService(repo);
  for (const raw of [
    {
      id,
      revision: "a".repeat(32),
      confirmation: "ELIMINAR",
      acknowledged: false,
    },
    {
      id,
      revision: "a".repeat(32),
      confirmation: "eliminar",
      acknowledged: true,
    },
    { id, revision: "mal", confirmation: "ELIMINAR", acknowledged: true },
    {
      id: "mal",
      revision: "a".repeat(32),
      confirmation: "ELIMINAR",
      acknowledged: true,
    },
    {
      id,
      revision: "a".repeat(32),
      confirmation: "ELIMINAR",
      acknowledged: true,
      can_delete: true,
    },
  ]) {
    assert.throws(
      () => service.remove(raw),
      (e: unknown) =>
        e instanceof CourseDeletionError && e.code === "confirmation",
    );
  }
  assert.equal(calls, 0);
  assert.throws(() => service.review("mal"), CourseDeletionError);
});

test("borrado: transmite el identificador exacto y propaga cambios concurrentes o relaciones", async () => {
  let received: unknown;
  const repo: CourseDeletionRepository = {
    async review() {
      throw Error("no se usa");
    },
    async remove(...args) {
      received = args;
      return args[0];
    },
  };
  const service = new CourseDeletionService(repo);
  const raw = {
    id,
    revision: "b".repeat(32),
    confirmation: "ELIMINAR",
    acknowledged: true,
  };
  assert.equal(await service.remove(raw), id);
  assert.deepEqual(received, [id, raw.revision, "ELIMINAR"]);
  for (const code of ["conflict", "blocked", "not_found"] as const) {
    repo.remove = async () => {
      throw new CourseDeletionError(code, "Revisión requerida");
    };
    await assert.rejects(
      service.remove(raw),
      (e: unknown) => e instanceof CourseDeletionError && e.code === code,
    );
  }
});
