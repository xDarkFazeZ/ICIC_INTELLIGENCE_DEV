import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { periodLabel } from "@/lib/period";
import {
  EditionDeletionError,
  editionDeletionRelationLabels,
} from "../deletion";
import { editionStatuses } from "../types";
import { getEditionDeletionService } from "../server/deletion-context";
import { deleteEditionAction } from "../server/delete-action";
import { EditionDeleteForm } from "./edition-delete-form";

const displayDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("es-MX", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(new Date(value + "T12:00:00Z"))
    : "Por definir";

export async function EditionDeleteReview({ id }: { id: string }) {
  let review;
  try {
    review = await (await getEditionDeletionService()).review(id);
  } catch (error) {
    unstable_rethrow(error);
    return (
      <Card role="alert" className="record-surface">
        <div className="record-heading">
          <h2>No se pudo revisar la edición</h2>
          <p>
            {error instanceof EditionDeletionError ||
            error instanceof PrototypeAccessError
              ? error.message
              : "No se pudo consultar la revisión. Inténtalo de nuevo."}
          </p>
        </div>
        <div className="record-form">
          <Button asChild variant="outline">
            <Link href="/admin/ediciones">Volver a ediciones</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const { edition, children, relations, can_delete, revision } = review;
  return (
    <Card className="record-surface">
      <div className="record-heading">
        <h2 className="break-words">
          {edition.course_title}, {edition.label ?? "Edición sin nombre"}
        </h2>
        <p>
          Revisa el curso, el periodo y el identificador antes de confirmar. La
          eliminación está disponible únicamente para grupos en captación sin relaciones
          de negocio.
        </p>
      </div>
      <div className="record-form space-y-6">
        <dl className="delete-course-identity">
          <div>
            <dt>Periodo</dt>
            <dd>{periodLabel(edition.period_month)}</dd>
          </div>
          <div>
            <dt>Estado</dt>
            <dd>{editionStatuses[edition.status] ?? edition.status}</dd>
          </div>
          <div>
            <dt>Fechas</dt>
            <dd>
              {displayDate(edition.start_date)} –{" "}
              {displayDate(edition.end_date)}
            </dd>
          </div>
          <div className="col-span-full">
            <dt>Identificador único</dt>
            <dd className="break-all font-mono text-xs">{edition.id}</dd>
          </div>
        </dl>

        <section aria-labelledby="edition-delete-children-title" className="space-y-3">
          <h3 className="text-sm font-semibold" id="edition-delete-children-title">
            Contenido propio de la edición
          </h3>
          <p className="text-xs leading-5 text-muted-foreground">
            Si confirmas, también se quitarán estas sesiones y tarifas. No se
            borrarán registros de personas ni solicitudes.
          </p>
          <dl className="delete-course-relations">
            <div>
              <dt>Sesiones que se quitarán</dt>
              <dd>{children.sessions}</dd>
            </div>
            <div>
              <dt>Tarifas que se quitarán</dt>
              <dd>{children.prices}</dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="edition-delete-relations-title"
          className="space-y-3"
        >
          <h3 className="text-sm font-semibold" id="edition-delete-relations-title">
            Relaciones que bloquean el borrado
          </h3>
          <p className="text-xs leading-5 text-muted-foreground">
            Se cuentan todos los estados, incluidos registros archivados.
          </p>
          <dl className="delete-course-relations">
            {Object.entries(editionDeletionRelationLabels).map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{relations[key as keyof typeof relations]}</dd>
              </div>
            ))}
          </dl>
        </section>

        {can_delete ? (
          <>
            <div className="notice notice-error">
              <h3 className="font-semibold">Borrado permanente</h3>
              <p className="mt-1 text-sm">
                Esta edición está en captación y no tiene relaciones de negocio.
                Se quitarán su registro, sus sesiones y sus tarifas; se
                conservará una constancia técnica.
              </p>
            </div>
            <EditionDeleteForm
              key={revision}
              action={deleteEditionAction.bind(null, edition.id, revision)}
              editionId={edition.id}
            />
          </>
        ) : (
          <div className="space-y-4">
            <div role="status" className="notice notice-error">
              <h3 className="font-semibold">Eliminación bloqueada</h3>
              <p className="mt-1 text-sm">
                {edition.status !== "borrador"
                  ? "Solo se eliminan ediciones en captación; los otros estados se conservan como historial. "
                  : ""}
                {Object.values(relations).some((count) => count > 0)
                  ? "Hay registros relacionados. No se eliminará ningún dato."
                  : "No se eliminará ningún dato."}
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href={"/admin/ediciones/" + edition.id}>
                Volver a la edición
              </Link>
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
