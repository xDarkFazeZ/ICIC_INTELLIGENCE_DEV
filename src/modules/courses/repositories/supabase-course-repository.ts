import "server-only";
import { withImage } from "../server/images";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { CourseError } from "../errors";
import type {
  CourseRecord,
  CourseWrite,
  CourseRepository,
  CourseListQuery,
  CourseList,
} from "../types";

const columns =
  "id,title,slug,category,level,description,syllabus,active,created_at";
function databaseError(error: { code?: string }, writing = false): never {
  if (error.code === "23505")
    throw new CourseError(
      "duplicate_slug",
      "Ya existe un curso con este identificador.",
      { slug: "El identificador ya está en uso. Elige otro." },
    );
  throw new CourseError(
    "database",
    writing
      ? "No se pudo comprobar el guardado. Revisa el listado antes de volver a intentarlo."
      : "No se pudo consultar el catálogo. Revisa la conexión de desarrollo e inténtalo de nuevo.",
  );
}
export class SupabaseCourseRepository implements CourseRepository {
  constructor(
    private readonly db: SupabaseClient<Database>,
    private readonly form?: FormData,
  ) {}
  async list(query: CourseListQuery): Promise<CourseList> {
    let request = this.db
      .from("courses")
      .select(columns, { count: "exact" })
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    if (query.q)
      request = request.ilike(
        "title",
        "%" + query.q.replace(/[\\%_]/g, "\\$&") + "%",
      );
    if (query.status !== "all")
      request = request.eq("active", query.status === "active");
    const start = (query.page - 1) * query.pageSize;
    const { data, error, count } = await request
      .range(start, start + query.pageSize - 1)
      .abortSignal(AbortSignal.timeout(15000));
    if (error) databaseError(error);
    return {
      records: data ?? [],
      total: count ?? 0,
      page: query.page,
      pageSize: query.pageSize,
    };
  }
  async findById(id: string) {
    const { data, error } = await this.db
      .from("courses")
      .select("*")
      .is("archived_at", null)
      .eq("id", id)
      .abortSignal(AbortSignal.timeout(15000))
      .maybeSingle();
    if (error) databaseError(error);
    return data;
  }
  async create(input: CourseWrite) {
    return withImage(this.db, this.form, null, async (fields) => {
      const { data, error } = await this.db
        .from("courses")
        .insert({ ...input, ...fields })
        .select("*")
        .abortSignal(AbortSignal.timeout(15000))
        .single();
      if (error) databaseError(error, true);
      if (!data)
        throw new CourseError(
          "database",
          "No se pudo comprobar el guardado. Revisa el listado antes de volver a intentarlo.",
        );
      return data;
    });
  }
  async update(id: string, input: CourseWrite, expected: CourseRecord) {
    return withImage(this.db, this.form, expected, async (fields) => {
      let request = this.db
        .from("courses")
        .update({
          ...input,
          ...("image_path" in fields
            ? { image_path: fields.image_path, image_alt: fields.image_alt }
            : {}),
        })
        .is("archived_at", null)
        .eq("id", id)
        .eq("title", expected.title)
        .eq("slug", expected.slug)
        .eq("active", expected.active);
      for (const field of [
        "category",
        "level",
        "description",
        "syllabus",
        "image_path",
        "image_alt",
      ] as const) {
        const value = expected[field];
        if (value === undefined) continue;
        request =
          value === null ? request.is(field, null) : request.eq(field, value);
      }
      const { data, error } = await request
        .select("*")
        .abortSignal(AbortSignal.timeout(15000))
        .maybeSingle();
      if (error) databaseError(error, true);
      return data;
    });
  }
}
