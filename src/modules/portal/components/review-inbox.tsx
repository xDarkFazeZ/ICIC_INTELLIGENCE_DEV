import { unstable_rethrow } from "next/navigation";
import Link from "next/link";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { InterestRepository } from "@/modules/interests/repository";
import { Flash } from "@/components/admin/flash";
import { Iniciales } from "@/components/icic/iniciales";
import { Card } from "@/components/ui/card";
import { mxn } from "@/modules/editions/pricing";
import { methodLabel, priceTypeLabel } from "../presentation";
import { PortalReviewForm } from "./review-form";
export async function PortalReviewInbox({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  let view;
  try {
    const query = await searchParams;
    const page = /^[1-9]\d{0,4}$/.test(String(query.pagina ?? ""))
      ? Number(query.pagina)
      : 1;
    const db = await getPrototypeDatabase();
    const { data, error, count } = await db
      .from("portal_interest_requests")
      .select(
        "request_id,edition_id,payload,state,interest_id,created_at,resolved_at,folio,registration",
        { count: "exact" },
      )
      .eq("state", "review")
      .order("created_at")
      .order("request_id")
      .range((page - 1) * 20, page * 20 - 1)
      .abortSignal(AbortSignal.timeout(15000));
    if (error) throw error;
    const repo = new InterestRepository(db);
    const rows = await Promise.all(
      (data ?? []).map(async (r) => ({
        ...r,
        matches: await repo.matches(r.payload.email, r.payload.phone_e164),
      })),
    );
    const editions = await db
      .from("course_editions")
      .select("id,label,course_id,period_month")
      .in("id", [...new Set(rows.map((r) => r.edition_id))])
      .abortSignal(AbortSignal.timeout(15000));
    if (editions.error) throw editions.error;
    const courses = editions.data?.length
      ? await db
          .from("courses")
          .select("id,title")
          .in(
            "id",
            editions.data.map((e) => e.course_id),
          )
          .abortSignal(AbortSignal.timeout(15000))
      : { data: [], error: null };
    if (courses.error) throw courses.error;

    view = { query, page, rows, editions, courses, count };
  } catch (e) {
    unstable_rethrow(e);
    return (
      <Card role="alert">
        No se pudo consultar la bandeja del portal. Reintenta en unos momentos.
      </Card>
    );
  }
  const { query, page, rows, editions, courses, count } = view;
  return (
    <div className="stack">
      {query.resultado === "resuelto" && (
        <Flash message="Solicitud revisada. Ya aparece en su curso; si era una preinscripción, también en Inscripciones y Pagos." />
      )}
      <p className="text-muted-foreground">
        {count === 1 ? "1 solicitud pendiente" : (count ?? 0) + " solicitudes pendientes"}. Al resolverla, la persona cuenta como interesada o preinscrita.
      </p>
      {rows.map((r) => {
        const ed = editions.data?.find((e) => e.id === r.edition_id);
        return (
          <Card key={r.request_id} className="is-narrow space-y-5">
            <div className="flex items-start gap-4">
              <Iniciales nombre={r.payload.full_name} />
              <div className="min-w-0 space-y-2">
              <h2 className="section-title">{r.payload.full_name}</h2>
              <p className="text-sm">
                {courses.data?.find((c) => c.id === ed?.course_id)?.title ??
                  "Curso no disponible"}
                {ed && ", " + (ed.label ?? ed.period_month)}
              </p>
              <p className="text-sm text-muted-foreground">
                Datos enviados: {r.payload.email || "sin correo"},{" "}
                {r.payload.phone_e164 || "sin teléfono"}
              </p>
              <p className="text-xs text-muted-foreground">
                Recibida:{" "}
                {new Intl.DateTimeFormat("es-MX", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "America/Mexico_City",
                }).format(new Date(r.created_at))}
              </p>
              {r.registration && (
                <p className="text-sm">
                  Preinscripción {r.folio}: {priceTypeLabel(r.registration.price_type)},{" "}
                  {r.registration.expected ? mxn(r.registration.expected) : "sin costo"}
                  {r.registration.method && ", " + methodLabel(r.registration.method)}
                  {r.registration.invoice && ", con factura"}
                  {r.registration.billing_name && <span className="block">Empresa o razón social: {r.registration.billing_name}</span>}
                </p>
              )}
              {r.payload.notes && (
                <p className="whitespace-pre-wrap text-sm">{r.payload.notes}</p>
              )}
              </div>
            </div>
            <PortalReviewForm requestId={r.request_id} email={r.payload.email} phone={r.payload.phone_e164} matches={r.matches} />
          </Card>
        );
      })}
      {!rows.length && (
        <div className="empty-state py-0!"><h2>No hay contactos por revisar</h2><p>Los registros del portal con datos repetidos aparecen aquí.</p></div>
      )}
      <nav
        aria-label="Páginas de la bandeja"
        className="mt-8 flex gap-5 [&_a]:underline"
      >
        {page > 1 && <Link href={"?pagina=" + (page - 1)}>Anterior</Link>}
        {page * 20 < (count ?? 0) && (
          <Link href={"?pagina=" + (page + 1)}>Siguiente</Link>
        )}
      </nav>
    </div>
  );
}
