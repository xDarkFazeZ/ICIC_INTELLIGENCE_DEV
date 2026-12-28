import { BarraCupo } from "@/components/icic/barra-cupo";
import { Button } from "@/components/ui/button";
import { attendanceBlock } from "../attendance";
import type { EditionItem } from "../types";

const ZONE = "America/Mexico_City";

function headline({ confirmed, capacity, min_participants, status }: EditionItem) {
  const enrolled = `${confirmed} ${confirmed === 1 ? "inscrito" : "inscritos"}`;
  if (["en_curso", "finalizada", "cancelada"].includes(status)) return enrolled;
  const missing = min_participants - confirmed;
  if (missing > 0)
    return missing === 1
      ? "Falta 1 inscrito para abrir"
      : `Faltan ${missing} inscritos para abrir`;
  if (capacity !== null && confirmed >= capacity) return "Grupo lleno";
  return "Ya tiene los inscritos para abrir";
}

function startLine({ sessions, start_date }: EditionItem) {
  const first = sessions.map((s) => s.starts_at).sort()[0];
  if (!first && !start_date) return "Sin fecha de inicio.";
  const at = new Date(first ?? start_date + "T12:00:00Z");
  const day = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: first ? ZONE : "UTC",
  }).format(at);
  const time = first
    ? " a las " +
      new Intl.DateTimeFormat("es-MX", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: ZONE,
      }).format(at)
    : "";
  return `Fecha de inicio: ${day}${time}.`;
}

/** La respuesta que se busca al abrir el grupo: si abre, cuándo y con cuántos. */
export function GroupStatus({ edition }: { edition: EditionItem }) {
  const { preinscribed } = edition;
  const block = attendanceBlock(edition);
  return (
    <section aria-label="Situación del grupo" className="panel space-y-4">
      <div>
        <h2 className="text-xl leading-7 font-semibold tracking-tight">{headline(edition)}</h2>
        <p className="text-sm text-muted-foreground">
          {startLine(edition)} Abre con {edition.min_participants}{" "}
          {edition.min_participants === 1 ? "inscrito" : "inscritos"}.
          {preinscribed > 0 &&
            ` Además hay ${preinscribed} ${preinscribed === 1 ? "preinscrito" : "preinscritos"}.`}
        </p>
      </div>
      <BarraCupo
        confirmados={edition.confirmed}
        preinscritos={preinscribed}
        minimo={edition.min_participants}
        cupo={edition.capacity}
        className="w-full"
      />
      {block ? <p className="text-sm text-muted-foreground">{block}</p> : (
        <div className="space-y-2">
          <Button asChild><a href={"/admin/ediciones/" + edition.id + "/asistencia"} download>Descargar lista de asistencia</a></Button>
          <p className="text-[13px] text-muted-foreground">Excel para el instructor, solo con los nombres de los inscritos.</p>
        </div>
      )}
    </section>
  );
}
