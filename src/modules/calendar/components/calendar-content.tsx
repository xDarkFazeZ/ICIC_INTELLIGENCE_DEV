import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { io } from "next/cache";
import { z } from "zod";
import { isMonth } from "@/lib/period";
import { Card } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import { getPublicOfferings } from "@/modules/portal/server/repository";
import { getAdministrativeCalendar } from "../server/repository";
import { getPoster } from "../server/posters";
import { MonthPoster } from "./month-poster";
import { PosterManager } from "./poster-manager";
import { DEFAULT_PLANNING_MONTH, dateKey, isDateKey } from "../model";
import type { CalendarSession } from "../types";
import { SessionCalendar } from "./session-calendar";
import "./calendar.css";
type Search = Promise<Record<string, string | string[] | undefined>>;
export function CalendarLoading() {
  return (
    <Card role="status" className="min-h-96">
      <p className="text-sm text-muted-foreground">Cargando calendario de sesiones…</p>
      <div className="mt-6 grid grid-cols-7 gap-2" aria-hidden="true">
        {Array.from({ length: 35 }, (_, i) => (
          <div
            key={i}
            className="h-12 animate-pulse rounded bg-muted sm:h-20"
          />
        ))}
      </div>
    </Card>
  );
}
export async function CalendarContent({
  searchParams,
  administrative = false,
}: {
  searchParams: Search;
  administrative?: boolean;
}) {
  let view, poster;
  const base = administrative ? "/admin/calendario" : "/calendario";
  try {
    const q = await searchParams;
    // Partial prefetching can resolve headers; the clock must still be read per request.
    await io();
    const today = dateKey(new Date());
    const offerings = administrative ? [] : await getPublicOfferings();
    const current = today.slice(0, 7);
    // Sin mes elegido: el que muestra el portal o, en el panel, el actual desde el arranque del sistema.
    const month =
      typeof q.periodo === "string"
        ? q.periodo
        : (offerings[0]?.period_month.slice(0, 7) ??
          (current > DEFAULT_PLANNING_MONTH ? current : DEFAULT_PLANNING_MONTH));
    if (!isMonth(month) || (q.curso && !z.uuid().safeParse(q.curso).success))
      throw new Error("INVALID_MONTH");
    let data;
    if (administrative) data = await getAdministrativeCalendar(month);
    else {
      const events: CalendarSession[] = offerings.flatMap((o) =>
        o.sessions
          .filter((s) => dateKey(s.starts_at).startsWith(month))
          .map((s) => ({
            id: s.id,
            edition_id: o.id,
            course_id: o.course_id,
            title: o.title,
            edition_label: o.label,
            starts_at: s.starts_at,
            ends_at: s.ends_at,
            status: "planeada",
            location: o.location,
            location_confirmed: o.location_confirmed,
            facilitator_name: o.facilitator_name,
            facilitator_status: o.facilitator_status,
            href: "/cursos/" + o.slug,
          })),
      );
      data = {
        events,
        courses: [
          ...new Map(
            offerings.map((o) => [
              o.course_id,
              { id: o.course_id, title: o.title, month: o.period_month.slice(0, 7) },
            ]),
          ).values(),
        ],
      };
    }
    const course = typeof q.curso === "string" ? q.curso : "";
    if (course && !data.courses.some((c) => c.id === course))
      throw new Error("INVALID_COURSE");
    const firstSession = data.events.find(
      (e) => !course || e.course_id === course,
    );
    const initialDay =
      typeof q.dia === "string" && isDateKey(q.dia) && q.dia.startsWith(month)
        ? q.dia
        : today.startsWith(month)
          ? today
          : firstSession
            ? dateKey(firstSession.starts_at)
            : month + "-01";
    const initialView: "month" | "agenda" =
      q.vista === "agenda" ? "agenda" : "month";
    view = { ...data, month, course, today, initialDay, initialView };
    poster = await getPoster(month);
  } catch (e) {
    unstable_rethrow(e);
    return (
      <>
        <PageHeading
          title={administrative ? "Calendario" : "Calendario de capacitación"}
        />
        <Card role="alert" className="space-y-3">
          <h2 className="text-lg font-semibold">
            No pudimos abrir el calendario
          </h2>
          <p className="text-sm text-muted-foreground">
            Revisa el mes seleccionado o vuelve a intentar la consulta. No se
            muestran sesiones sin conexión.
          </p>
          <Link href={base} className="text-sm text-primary underline">
            Volver al calendario
          </Link>
        </Card>
      </>
    );
  }
  return (
    <>
      <PageHeading
        title={
          administrative
            ? "Calendario"
            : "Calendario de capacitaciones"
        }
        description={
          administrative
            ? undefined
            : "Elige un curso o un día para ver sus detalles. Usa la lupa para buscar por mes o por curso."
        }
      />
      {administrative && (
        <PosterManager key={"imagen-" + view.month} month={view.month} poster={poster} />
      )}
      {/* Con imagen, el portal la muestra a la izquierda y las sesiones a la derecha. */}
      <div className={!administrative && poster ? "calendar-split" : undefined}>
        {!administrative && poster && <MonthPoster month={view.month} poster={poster} />}
        <SessionCalendar
          key={view.month + view.course}
          {...view}
          base={base}
          administrative={administrative}
        />
      </div>
    </>
  );
}
