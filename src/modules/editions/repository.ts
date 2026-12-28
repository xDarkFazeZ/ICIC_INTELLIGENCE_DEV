import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { EditionError, type EditionWriter } from "./service";
import type { Edition, EditionItem, EditionPayload } from "./types";
const columns =
  "id,course_id,plan_id,label,period_month,origin,status,start_date,end_date,modality,location,syllabus,min_participants,capacity,notes,revision,created_at,activity_type,facilitator_name,facilitator_role,facilitator_status,location_confirmed,syllabus_delivery,portal_interest_enabled,visibility";
const timeout = () => AbortSignal.timeout(15000);
function fail(error: { message?: string; code?: string }): never {
  const messages: Record<string, string> = {
    ICIC_INVALID_PROGRAM:
      "Revisa el instructor, las tarifas y las sesiones de la edición.",
    ICIC_INVALID_PRICE: "Revisa las tarifas y la regla de IVA por factura.",
    ICIC_INVALID_SESSION: "Revisa las fechas y horas de las sesiones.",
    ICIC_OVERLAPPING_SESSIONS:
      "Las sesiones de una edición no pueden traslaparse.",
    ICIC_SESSION_IN_USE:
      "Esta edición ya tiene inscripciones. Los cambios de sesiones requieren revisar a las personas inscritas.",
    ICIC_PLAN_PERIOD_MISMATCH:
      "El periodo debe coincidir con el plan mensual de esta edición.",
    ICIC_INVALID_EDITION: "Revisa los datos de la edición.",
    ICIC_INVALID_PERIOD: "Selecciona un mes válido.",
    ICIC_EDITION_NOT_FINISHED:
      "Para registrar una edición finalizada, las fechas son obligatorias y el fin no puede estar en el futuro.",
    ICIC_EDITION_CONFLICT:
      "Otra captura modificó esta edición. Recarga antes de guardar.",
    ICIC_EDITION_COURSE_IMMUTABLE:
      "Una edición conserva su curso. Crea otra edición para un curso diferente.",
    ICIC_EDITION_PERIOD_IN_USE:
      "La edición tiene intereses o inscripciones vinculadas. No puedes cambiar su periodo desde este formulario.",
    ICIC_EDITION_HAS_ENROLLMENTS:
      "Revisa las inscripciones y sus condiciones antes de cancelar esta edición.",
    ICIC_EDITION_WORKFLOW_REQUIRED:
      "Esta edición requiere el flujo de aprobación y publicación para modificarla.",
    ICIC_EDITION_NOT_FOUND: "No encontramos la edición.",
    ICIC_COURSE_NOT_FOUND: "El curso ya no está disponible.",
    ICIC_EDITION_PRICE_IN_USE:
      "El precio está referenciado por una inscripción y debe conservarse.",
    ICIC_REQUEST_CHANGED:
      "Este formulario ya creó una edición con otros datos. Revisa el listado antes de abrir otra captura.",
  };
  throw new EditionError(
    messages[error.message ?? ""] ??
      (error.code === "PGRST202"
        ? "El servicio no está disponible. Contacta al administrador."
        : "No se pudo comprobar la operación. Revisa el listado o reintenta con el mismo formulario."),
  );
}
export class EditionRepository implements EditionWriter {
  constructor(private readonly db: SupabaseClient<Database>) {}
  async save(id: string, revision: number, payload: EditionPayload) {
    const { data, error } = await this.db
      .rpc("icic_save_edition_program", {
        p_id: id,
        p_revision: revision,
        p_payload: payload,
      })
      .abortSignal(timeout());
    if (error) fail(error);
    if (!data)
      throw new EditionError("No se recibió confirmación del guardado.");
    return data;
  }
  async courseOptions(selectedId?: string) {
    const options = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await this.db
        .from("courses")
        .select("id,title,active")
        .is("archived_at", null)
        .order("title")
        .order("id")
        .range(offset, offset + 499)
        .abortSignal(timeout());
      if (error) fail(error);
      options.push(...(data ?? []));
      if (!data || data.length < 500) break;
    }
    if (selectedId && !options.some((c) => c.id === selectedId)) {
      const { data: course, error: courseError } = await this.db
        .from("courses")
        .select("id,title,active")
        .is("archived_at", null)
        .eq("id", selectedId)
        .abortSignal(timeout())
        .maybeSingle();
      if (courseError) fail(courseError);
      if (course) options.unshift(course);
    }
    return options;
  }
  private async hydrate(rows: Edition[]): Promise<EditionItem[]> {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const [courses, prices, enrollments, sessions] = await Promise.all([
      this.db
        .from("courses")
        .select("id,title,active")
        .in("id", [...new Set(rows.map((r) => r.course_id))])
        .abortSignal(timeout()),
      this.db
        .from("edition_prices")
        .select(
          "id,edition_id,price_type,base_amount,tax_amount,currency,tax_mode,invoice_tax_rate",
        )
        .in("edition_id", ids)
        .abortSignal(timeout()),
      this.db
        .rpc("icic_edition_enrollment_counts", { p_edition_ids: ids })
        .abortSignal(timeout()),
      this.db
        .from("edition_sessions")
        .select("id,edition_id,room_id,starts_at,ends_at", { count: "exact" })
        .in("edition_id", ids)
        .order("starts_at")
        .order("id")
        .limit(1000)
        .abortSignal(timeout()),
    ]);
    if (courses.error) fail(courses.error);
    if (prices.error) fail(prices.error);
    if (enrollments.error) fail(enrollments.error);
    if (sessions.error) fail(sessions.error);
    if ((sessions.count ?? 0) > 1000)
      throw new EditionError(
        "El periodo contiene más sesiones de las que admite esta vista. Acota la consulta para obtener un resumen completo.",
      );
    return rows.map((row) => {
      const price = prices.data?.find(
        (p) => p.edition_id === row.id && p.price_type === "publico",
      );
      const counts = enrollments.data?.find((e) => e.edition_id === row.id);
      const course = courses.data?.find((c) => c.id === row.course_id);
      return {
        ...row,
        course_title: course?.title ?? "Curso no disponible",
        course_active: course?.active ?? null,
        public_base: price ? String(price.base_amount) : "",
        public_tax: price ? String(price.tax_amount) : "",
        linked_interests: Number(counts?.linked_requests ?? 0),
        preinscribed: Number(counts?.preinscribed_count ?? 0),
        confirmed: Number(counts?.confirmed_count ?? 0),
        prices: prices.data?.filter((p) => p.edition_id === row.id) ?? [],
        sessions: sessions.data?.filter((s) => s.edition_id === row.id) ?? [],
      };
    });
  }
  async list(query: {
    page: number;
    courseId?: string;
    period?: string;
    status?: string;
  }) {
    let request = this.db
      .from("course_editions")
      .select(columns, { count: "exact" })
      .is("archived_at", null)
      .order("period_month", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .order("id");
    if (query.courseId) request = request.eq("course_id", query.courseId);
    if (query.period)
      request = request.eq("period_month", query.period + "-01");
    if (query.status) request = request.eq("status", query.status);
    const { data, error, count } = await request
      .range((query.page - 1) * 10, query.page * 10 - 1)
      .abortSignal(timeout());
    if (error) fail(error);
    return { items: await this.hydrate(data ?? []), total: count ?? 0 };
  }
  async detail(id: string) {
    const { data, error } = await this.db
      .from("course_editions")
      .select(columns)
      .is("archived_at", null)
      .eq("id", id)
      .abortSignal(timeout())
      .maybeSingle();
    if (error) fail(error);
    return data ? (await this.hydrate([data]))[0] : null;
  }
  async planningSummary(period: string) {
    const { data, error } = await this.db
      .from("monthly_plans")
      .select("id,month,institutional_target,demand_target,status")
      .eq("month", period + "-01")
      .abortSignal(timeout())
      .maybeSingle();
    if (error) fail(error);
    if (!data) return null;
    const count = await this.db
      .from("course_editions")
      .select("id", { count: "exact", head: true })
      .is("archived_at", null)
      .eq("plan_id", data.id)
      .neq("status", "cancelada")
      .abortSignal(timeout());
    if (count.error) fail(count.error);
    return { ...data, programmed: count.count ?? 0 };
  }
  async forPeriod(period: string) {
    const { data, error } = await this.db
      .from("course_editions")
      .select(columns)
      .is("archived_at", null)
      .eq("period_month", period + "-01")
      .order("start_date")
      .order("id")
      .limit(101)
      .abortSignal(timeout());
    if (error) fail(error);
    if ((data?.length ?? 0) > 100)
      throw new EditionError(
        "Hay más de 100 ediciones en este periodo. Utiliza el listado paginado para consultarlas.",
      );
    return this.hydrate(data ?? []);
  }
}
