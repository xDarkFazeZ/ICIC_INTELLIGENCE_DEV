import { CalendarDays, Clock3, MapPin, MonitorPlay, UserRound } from "lucide-react";
import { modalityLabel } from "../presentation";
import { sessionDates, sessionHours } from "../schedule";
import type { getTrackedCourse } from "../server/tracking";
import { CourseImage } from "./course-image";

type Course = Awaited<ReturnType<typeof getTrackedCourse>>;

export function TrackedCourse({ title, edition, course }: { title: string; edition: string | null; course: Course }) {
  const pending = (value: string | null, confirmed: boolean) =>
    value ? value + (confirmed ? "" : ", por confirmar") : "Por confirmar";
  const facts = course && [
    [CalendarDays, "Fechas", sessionDates(course.sessions)],
    [Clock3, "Horario", sessionHours(course.sessions)],
    [MonitorPlay, "Modalidad", modalityLabel(course.modality)],
    [MapPin, "Lugar", pending(course.location, course.location_confirmed)],
    [UserRound, course.facilitator_role === "ponentes" ? "Ponentes" : "Instructor",
      pending(course.facilitator_name, course.facilitator_status === "confirmado")],
  ] as const;
  return (
    <aside className="tracking-course" aria-labelledby="tracking-course-title">
      {course && (
        <div className="tracking-photo">
          <CourseImage offering={course} sizes="(max-width: 1023px) 92vw, 480px" eager decorative />
        </div>
      )}
      <h2 id="tracking-course-title">{title}</h2>
      {edition && <p>{edition}</p>}
      {facts && (
        <dl>
          {facts.map(([Icon, label, value]) => (
            <div key={label}><Icon aria-hidden="true" /><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}
    </aside>
  );
}
