import { createHash } from "node:crypto";
import {
  courseInputSchema,
  courseIdSchema,
  courseRevisionSchema,
} from "../schemas/course";
import { CourseError } from "../errors";
import type {
  CourseRecord,
  CourseRepository,
  CourseWrite,
  CourseListQuery,
} from "../types";

export function courseRevision(course: CourseRecord) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        course.title,
        course.slug,
        course.category,
        course.level,
        course.description,
        course.syllabus,
        course.active,
        course.image_path,
        course.image_alt,
      ]),
    )
    .digest("hex");
}
function parseInput(raw: unknown): CourseWrite {
  const result = courseInputSchema.safeParse(raw);
  if (!result.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? "");
      if (field) fieldErrors[field] ??= issue.message;
    }
    throw new CourseError(
      "validation",
      "Revisa los campos señalados antes de guardar.",
      fieldErrors,
    );
  }
  const input = result.data;
  return {
    ...input,
    category: input.category || null,
    level: input.level || null,
    description: input.description || null,
    syllabus: input.syllabus || null,
  };
}
export class CourseService {
  constructor(private readonly repository: CourseRepository) {}
  list(query: CourseListQuery) {
    return this.repository.list(query);
  }
  async get(id: string) {
    if (!courseIdSchema.safeParse(id).success)
      throw new CourseError("not_found", "No encontramos este curso.");
    const course = await this.repository.findById(id);
    if (!course)
      throw new CourseError("not_found", "No encontramos este curso.");
    return course;
  }
  create(raw: unknown) {
    return this.repository.create(parseInput(raw));
  }
  async update(id: string, expectedRevision: string, raw: unknown) {
    const input = parseInput(raw);
    if (!courseRevisionSchema.safeParse(expectedRevision).success)
      throw new CourseError(
        "conflict",
        "El formulario no tiene una versión válida. Recarga la página antes de guardar.",
      );
    const current = await this.get(id);
    if (courseRevision(current) !== expectedRevision)
      throw new CourseError(
        "conflict",
        "Este curso cambió desde que abriste el formulario. Recarga la página y revisa los cambios.",
      );
    const updated = await this.repository.update(id, input, current);
    if (!updated)
      throw new CourseError(
        "conflict",
        "El curso cambió durante el guardado. Recarga la página y revisa los cambios.",
      );
    return updated;
  }
}
