import Link from "next/link";
import { ArrowRight, Clock3, MapPin } from "lucide-react";
import { Estado } from "@/components/icic/estado";
import { StatusBadge } from "@/components/ui/status-badge";
import { dateKey, dayLabel, timeLabel } from "../model";
import type { CalendarSession } from "../types";

export function SessionDetail({
  event,
  administrative,
}: {
  event: CalendarSession;
  administrative: boolean;
}) {
  return (
    <article className="calendar-session-detail">
      {administrative ? <Estado dominio="edicion" valor={event.status} className="text-[13px]" /> : <StatusBadge status={event.status} />}
      <h4 className="mt-3 text-sm font-semibold leading-6">{event.title}</h4>
      <p className="mt-1 text-xs text-muted-foreground">{event.edition_label}</p>
      <p className="mt-3 flex items-start gap-2 text-sm">
        <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {timeLabel(event.starts_at)} a {timeLabel(event.ends_at)} hrs
        {dateKey(event.ends_at) !== dateKey(event.starts_at)
          ? (administrative ? ", finaliza el " : " · Finaliza el ") + dayLabel(dateKey(event.ends_at))
          : ""}
      </p>
      <p className="mt-2 flex items-start gap-2 text-sm leading-6">
        <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0" />
        <span>
          {event.location ?? "Ubicación por confirmar"}
          {event.location && !event.location_confirmed
            ? (administrative ? ", por confirmar" : " · Por confirmar")
            : ""}
        </span>
      </p>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {event.facilitator_name ?? "Responsable por confirmar"}
        {event.facilitator_name && event.facilitator_status !== "confirmado"
          ? (administrative ? ", por confirmar" : " · Por confirmar")
          : ""}
      </p>
      <Link
        href={event.href}
        className="mt-4 inline-flex min-h-control items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        {administrative ? "Ver edición" : "Ver actividad"}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </article>
  );
}
