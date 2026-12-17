import { unstable_rethrow } from "next/navigation";
import Link from "next/link";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { InterestRepository } from "@/modules/interests/repository";
import { Card } from "@/components/ui/card";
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
        "request_id,edition_id,payload,state,interest_id,created_at,resolved_at",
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
    <div className="space-y-5">
      {query.resultado === "resuelto" && (
        <Card role="status">
          Solicitud revisada. El interés ya se refleja en el curso y periodo
          correspondientes.
        </Card>
      )}
      <p className="text-sm text-muted">
        {count ?? 0} solicitudes pendientes de verificar identidad. Se cuentan
        como interesados al resolverlas, evitando duplicar personas.
      </p>
      {rows.map((r) => {
        const ed = editions.data?.find((e) => e.id === r.edition_id);
        return (
          <Card key={r.request_id} className="space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">{r.payload.full_name}</h2>
              <p className="text-sm">
                {courses.data?.find((c) => c.id === ed?.course_id)?.title ??
                  "Curso no disponible"}{" "}
                · {ed?.label ?? ed?.period_month}
              </p>
              <p className="text-sm text-muted">
                Datos enviados: {r.payload.email || "Sin correo"} ·{" "}
                {r.payload.phone_e164 || "Sin teléfono"}
              </p>
              <p className="text-xs text-muted">
                Recibida:{" "}
                {new Intl.DateTimeFormat("es-MX", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "America/Mexico_City",
                }).format(new Date(r.created_at))}
              </p>
              {r.payload.notes && (
                <p className="whitespace-pre-wrap text-sm">{r.payload.notes}</p>
              )}
            </div>
            <PortalReviewForm requestId={r.request_id} matches={r.matches} />
          </Card>
        );
      })}
      {!rows.length && (
        <Card>No hay solicitudes pendientes en esta página.</Card>
      )}
      <nav
        aria-label="Páginas de la bandeja"
        className="flex gap-5 text-sm text-primary"
      >
        {page > 1 && <Link href={"?pagina=" + (page - 1)}>Anterior</Link>}
        {page * 20 < (count ?? 0) && (
          <Link href={"?pagina=" + (page + 1)}>Siguiente</Link>
        )}
      </nav>
    </div>
  );
}
