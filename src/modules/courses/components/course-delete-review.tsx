import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getCourseDeletionService } from "../server/deletion-context";
import { deleteCourseAction } from "../server/delete-action";
import { CourseDeletionError, deletionRelationLabels } from "../deletion";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { CourseDeleteForm } from "./course-delete-form";

export async function CourseDeleteReview({ id }: { id: string }) {
  let review;
  try {
    review = await (await getCourseDeletionService()).review(id);
  } catch (error) {
    unstable_rethrow(error);
    return (
      <Card role="alert" className="record-surface">
        <div className="record-heading">
          <h2>No se pudo revisar el curso</h2>
          <p>
            {error instanceof CourseDeletionError ||
            error instanceof PrototypeAccessError
              ? error.message
              : "No se pudo consultar la revisión. Inténtalo de nuevo."}
          </p>
        </div>
        <div className="record-form">
          <Button asChild variant="outline">
            <Link href="/admin/cursos">Volver al catálogo</Link>
          </Button>
        </div>
      </Card>
    );
  }
  const { course, relations, can_delete, revision } = review;
  return (
    <Card className="record-surface">
      <div className="record-heading">
        <h2 className="break-words">{course.title}</h2>
        <p>
          Verifica la fecha de alta y el identificador. Puede haber cursos con
          el mismo nombre.
        </p>
      </div>
      <div className="record-form space-y-6">
        <dl className="delete-course-identity">
          <div>
            <dt>Fecha de alta, hora de Aguascalientes</dt>
            <dd>
              {new Intl.DateTimeFormat("es-MX", {
                dateStyle: "long",
                timeStyle: "short",
                timeZone: "America/Mexico_City",
              }).format(new Date(course.created_at))}
            </dd>
          </div>
          <div>
            <dt>Estado del catálogo</dt>
            <dd>{course.active ? "Activo" : "Inactivo"}</dd>
          </div>
          <div className="col-span-full">
            <dt>Identificador único</dt>
            <dd className="break-all font-mono text-xs">{course.id}</dd>
          </div>
          <div className="col-span-full">
            <dt>Identificador del curso</dt>
            <dd className="break-all">{course.slug}</dd>
          </div>
        </dl>
        <section aria-labelledby="delete-relations-title" className="space-y-3">
          <h3 className="text-sm font-semibold" id="delete-relations-title">
            Datos relacionados
          </h3>
          <p className="text-xs leading-5 text-muted-foreground">
            Conteos de todos los estados, incluidos registros archivados. Para
            eliminar este curso, todos deben estar en cero.
          </p>
          <dl className="delete-course-relations">
            {Object.entries(deletionRelationLabels).map(([key, label]) => (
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
                Este curso no tiene datos relacionados. Se eliminará su registro
                y dejará de aparecer en el catálogo administrativo.
              </p>
            </div>
            <CourseDeleteForm
              key={revision}
              action={deleteCourseAction.bind(null, course.id, revision)}
              courseId={course.id}
            />
          </>
        ) : (
          <div className="space-y-4">
            <div role="status" className="notice notice-error">
              <h3 className="font-semibold">Eliminación bloqueada</h3>
              <p className="mt-1 text-sm">
                {course.active
                  ? "Este curso está activo en el catálogo. "
                  : "Este curso ya está inactivo y su oferta está oculta en el portal. "}
                El borrado está bloqueado por los datos relacionados indicados
                arriba. Desactivarlo no elimina esas relaciones ni habilita el
                borrado definitivo.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href={"/admin/ediciones?curso_id=" + course.id}>
                  Ver ediciones vinculadas
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={"/admin/solicitudes?curso_id=" + course.id}>
                  Ver solicitudes del curso
                </Link>
              </Button>
            </div>
            <Button asChild variant="outline">
              <Link href={"/admin/cursos/" + course.id + "/editar"}>
                {course.active
                  ? "Editar estado del catálogo"
                  : "Volver a la ficha del curso"}
              </Link>
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
