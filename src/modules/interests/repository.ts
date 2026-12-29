import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { InterestError, type InterestWriter } from "./service";
import type { InterestListQuery } from "./list-query";
import { periodArgs } from "@/lib/period";
import { dateKey } from "../calendar/model";
import { editionChoices } from "./edition-choice";
import { namePatterns, personHints, rankPeople, type PersonHints } from "./person-search";
import { type CapturePayload, type Interest, type InterestItem } from "./types";

const personColumns =
  "id,full_name,email,phone_e164,profession,employment,created_at";
const interestColumns =
  "id,person_id,company_id,course_id,requested_topic,type,requested_seats,preferred_schedule,preferred_level,requested_hours,preferred_location,required_documents,status,source,created_at,period_month,edition_id,archived_at";
const timeout = () => AbortSignal.timeout(15000);
function fail(
  error: { code?: string; message?: string },
  writing = false,
): never {
  const messages: Record<string, string> = {
    ICIC_INVALID_PERIOD: "Selecciona un mes válido.",
    ICIC_DUPLICATE_PERIOD:
      "La persona ya tiene una solicitud abierta para ese curso o tema en el periodo elegido. Revisa ambas solicitudes.",
    ICIC_INTEREST_NOT_PENDING:
      "La solicitud está cerrada o ya tiene una inscripción en este curso y periodo. Su historial debe conservarse.",
    ICIC_INTEREST_EDITION_MISMATCH:
      "Elige una edición en borrador del mismo curso y mes solicitado.",
    ICIC_TOPIC_REVIEW_REQUIRED:
      "Esta persona tiene varias solicitudes abiertas con ese tema. Revisa el historial y selecciona el curso correspondiente.",
    ICIC_REQUEST_CHANGED:
      "Esta captura ya se guardó con otros datos. Revisa el listado y abre un formulario nuevo.",
    ICIC_PERSON_NOT_FOUND:
      "La persona ya no está disponible. Vuelve a seleccionarla.",
    ICIC_COURSE_NOT_FOUND:
      "El curso ya no está disponible. Vuelve a seleccionarlo.",
    ICIC_INTEREST_NOT_FOUND: "La solicitud ya no está disponible.",
    ICIC_LINK_CONFLICT:
      "La solicitud cambió o ya tiene curso. Recarga para revisar su estado.",
    ICIC_DUPLICATE_LINK:
      "Esta persona ya tiene un interés abierto en ese curso. Revisa ambas solicitudes antes de vincularlas.",
    ICIC_INVALID_INPUT: "Revisa los datos de la solicitud.",
  };
  if (error.message && messages[error.message])
    throw new InterestError(messages[error.message]);
  if (error.code === "PGRST202")
    throw new InterestError(
      "El servicio no está disponible. Contacta al administrador.",
    );
  throw new InterestError(
    writing
      ? "No se pudo comprobar el guardado. Puedes reintentar con el mismo formulario: la captura evita duplicados."
      : "No se pudieron consultar las solicitudes. Revisa la conexión e inténtalo de nuevo.",
  );
}
export class InterestRepository implements InterestWriter {
  constructor(private readonly db: SupabaseClient<Database>,
    private readonly registration?: { public_discount: boolean; edition_id: string; price_id: string; invoice: boolean; expected: number }) {}
  async matches(email: string, phone: string) {
    const results = await Promise.all([
      email
        ? this.db
            .from("people")
            .select(personColumns)
            .is("archived_at", null)
            .ilike("email", email.replace(/[\\%_]/g, "\\$&"))
            .limit(20)
            .abortSignal(timeout())
        : Promise.resolve({ data: [], error: null }),
      phone
        ? this.db
            .from("people")
            .select(personColumns)
            .is("archived_at", null)
            .eq("phone_e164", phone)
            .limit(20)
            .abortSignal(timeout())
        : Promise.resolve({ data: [], error: null }),
    ]);
    for (const result of results) if (result.error) fail(result.error);
    return Array.from(
      new Map(
        results.flatMap((r) => r.data ?? []).map((p) => [p.id, p]),
      ).values(),
    );
  }
  async capture(requestId: string, payload: CapturePayload) {
    const { data, error } = await (this.registration
      ? this.db.rpc("icic_capture_registration", {
        p_request_id: requestId,
        p_payload: { ...payload, ...this.registration },
      })
      : this.db.rpc("icic_capture_interest", {
        p_request_id: requestId,
        p_payload: payload,
      }))
      .abortSignal(timeout());
    if (error && this.registration && ["INVALID_INTEREST","INVALID_EDITION","PRICE_CHANGED","23505"].includes(error.code === "23505" ? error.code : error.message))
      throw new InterestError("Revisa si la persona ya está preinscrita o si cambió la edición o la tarifa.");
    if (error?.message === "ICIC_CONTACT_REVIEW_REQUIRED")
      throw new InterestError(
        "Encontramos personas con ese contacto. Selecciona a la persona correcta o confirma que es otra persona que comparte los datos.",
        undefined,
        await this.matches(payload.email, payload.phone_e164),
      );
    if (error) fail(error, true);
    if (!data)
      throw new InterestError(
        "No se recibió la confirmación. Reintenta con el mismo formulario.",
      );
    return data;
  }
  async link(interestId: string, courseId: string) {
    const { error } = await this.db
      .rpc("icic_link_interest", {
        p_interest_id: interestId,
        p_course_id: courseId,
      })
      .abortSignal(timeout());
    if (error) fail(error, true);
  }
  async searchPeople(query: string) {
    const patterns = namePatterns(query);
    if (!patterns.length) return [];
    let request = this.db
      .from("people")
      .select(personColumns)
      .is("archived_at", null);
    for (const pattern of patterns)
      request = request.regexIMatch("full_name", pattern);
    const { data, error } = await request
      .order("full_name")
      .limit(20)
      .abortSignal(timeout());
    if (error) fail(error);
    return data ?? [];
  }
  /** Coincidencias parciales mientras se captura; solo sugiere, nunca decide. */
  async suggestPeople(input: PersonHints) {
    const { name, email, phone } = personHints(input);
    const contact = async (column: "email" | "phone_e164", pattern: string) => {
      const { data, error } = await this.db
        .from("people")
        .select(personColumns)
        .is("archived_at", null)
        .ilike(column, pattern)
        .order("full_name")
        .limit(20)
        .abortSignal(timeout());
      if (error) fail(error);
      return data ?? [];
    };
    return rankPeople(
      await Promise.all([
        phone ? contact("phone_e164", "%" + phone + "%") : [],
        email ? contact("email", email.replace(/[\\%_]/g, "\\$&") + "%") : [],
        name ? this.searchPeople(name) : [],
      ]),
    );
  }
  async upcomingEditions() {
    const { data: editions, error } = await this.db
      .from("course_editions")
      .select("id,course_id,label,period_month,start_date,end_date")
      .is("archived_at", null)
      .not("period_month", "is", null)
      .in("status", ["borrador", "aprobada", "publicada"])
      .order("period_month", { ascending: false })
      .order("id")
      .limit(200)
      .abortSignal(timeout());
    if (error) fail(error);
    if (!editions?.length) return [];
    const sessions = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error: sessionError } = await this.db
        .from("edition_sessions")
        .select("edition_id,starts_at,ends_at")
        .in("edition_id", editions.map((e) => e.id))
        .order("starts_at")
        .order("id")
        .range(offset, offset + 499)
        .abortSignal(timeout());
      if (sessionError) fail(sessionError);
      sessions.push(...(data ?? []));
      if (!data || data.length < 500) break;
    }
    return editionChoices(editions, sessions, dateKey(new Date()));
  }
  async person(id: string) {
    const { data, error } = await this.db
      .from("people")
      .select(personColumns)
      .is("archived_at", null)
      .eq("id", id)
      .abortSignal(timeout())
      .maybeSingle();
    if (error) fail(error);
    return data;
  }
  async courses(query = "") {
    const { data, error } = await this.db
      .from("courses")
      .select("id,title,active")
      .is("archived_at", null)
      .ilike("title", "%" + query.replace(/[\\%_]/g, "\\$&") + "%")
      .order("title")
      .limit(25)
      .abortSignal(timeout());
    if (error) fail(error);
    return data ?? [];
  }
  private async hydrate(records: Interest[]): Promise<InterestItem[]> {
    if (!records.length) return [];
    const courseIds = records.flatMap((r) =>
      r.course_id ? [r.course_id] : [],
    );
    const [people, courses] = await Promise.all([
      this.db
        .from("people")
        .select(personColumns)
        .is("archived_at", null)
        .in("id", [...new Set(records.map((r) => r.person_id))])
        .abortSignal(timeout()),
      courseIds.length
        ? this.db
            .from("courses")
            .select("id,title,active")
            .is("archived_at", null)
            .in("id", [...new Set(courseIds)])
            .abortSignal(timeout())
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (people.error) fail(people.error);
    if (courses.error) fail(courses.error);
    return records.map((r) => {
      const person = people.data?.find((p) => p.id === r.person_id);
      if (!person)
        throw new InterestError(
          "No se pudo cargar la persona de una solicitud.",
        );
      return {
        ...r,
        person,
        course: courses.data?.find((c) => c.id === r.course_id) ?? null,
      };
    });
  }
  async list(query: InterestListQuery) {
    const request = this.db
      .rpc(
        "icic_individual_interests",
        {
          p_course_id: query.courseId,
          p_topic: query.topic,
          p_person_id: query.personId,
          p_outside: query.outside,
          p_open_only: query.openOnly,
          p_edition_id: query.editionId,
          ...periodArgs(query.period),
        },
        { count: "exact" },
      )
      .select(interestColumns)
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    const { data, error, count } = await request
      .range((query.page - 1) * 20, query.page * 20 - 1)
      .abortSignal(timeout());
    if (error) fail(error);
    return { items: await this.hydrate(data ?? []), total: count ?? 0 };
  }
  async detail(id: string) {
    const { data, error } = await this.db
      .from("interests")
      .select(interestColumns)
      .is("archived_at", null)
      .eq("id", id)
      .eq("type", "individual")
      .abortSignal(timeout())
      .maybeSingle();
    if (error) fail(error);
    if (!data) return null;
    const { data: events, error: eventError } = await this.db
      .from("interest_events")
      .select("id,interest_id,staff_id,event_type,channel,notes,occurred_at")
      .eq("interest_id", id)
      .order("occurred_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(100)
      .abortSignal(timeout());
    if (eventError) fail(eventError);
    const pending = await this.db
      .rpc("icic_interest_is_pending", { i: data })
      .abortSignal(timeout());
    if (pending.error) fail(pending.error);
    return {
      item: (await this.hydrate([data]))[0],
      events: events ?? [],
      isPending: pending.data ?? false,
    };
  }
  async topics(period?: string) {
    const { data, error } = await this.db
      .rpc("icic_interest_topics", periodArgs(period))
      .abortSignal(timeout());
    if (error) fail(error);
    return data ?? [];
  }
  async courseCounts(courseIds?: string[], period?: string) {
    if (courseIds && !courseIds.length) return [];
    const { data, error } = await this.db
      .rpc("icic_course_interest_counts", {
        ...(courseIds ? { p_course_ids: courseIds } : {}),
        ...periodArgs(period),
      })
      .abortSignal(timeout());
    if (error) fail(error);
    return data ?? [];
  }
  async setPeriod(id: string, period: string, editionId: string) {
    const { error } = await this.db
      .rpc("icic_set_interest_period", {
        p_interest_id: id,
        p_period: period,
        p_edition_id: editionId || undefined,
      })
      .abortSignal(timeout());
    if (error) fail(error, true);
  }
  async editionOptions(courseId: string) {
    const { data, error } = await this.db
      .from("course_editions")
      .select("id,label,period_month,status")
      .is("archived_at", null)
      .eq("course_id", courseId)
      .order("period_month", { ascending: false })
      .limit(100)
      .abortSignal(timeout());
    if (error) fail(error);
    return data ?? [];
  }
}
