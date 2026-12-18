import { unstable_rethrow } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeading } from "@/components/ui/page-heading";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CourseForm } from "@/modules/courses/components/course-form";
import { imageUrl } from "@/modules/courses/schemas/image";
import { CourseLoading } from "@/modules/courses/components/course-loading";
import { CourseProblem } from "@/modules/courses/components/course-problem";
import { getCourseService } from "@/modules/courses/server/context";
import { updateCourseAction } from "@/modules/courses/server/actions";
import { CourseError } from "@/modules/courses/errors";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { courseRevision } from "@/modules/courses/services/course-service";

export const metadata: Metadata = { title: "Editar curso" };
async function EditCourseContent({
  params,
}: PageProps<"/admin/cursos/[id]/editar">) {
  let course;
  try {
    course = await (await getCourseService()).get((await params).id);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof CourseError && error.code === "not_found")
      return (
        <Card className="space-y-4">
          <h2 className="text-xl font-semibold">Curso no disponible</h2>
          <p className="text-sm text-muted">
            El curso solicitado no existe en este catálogo.
          </p>
          <Button asChild variant="outline">
            <Link href="/admin/cursos">Volver al listado</Link>
          </Button>
        </Card>
      );
    return (
      <CourseProblem
        message={
          error instanceof CourseError || error instanceof PrototypeAccessError
            ? error.message
            : "No se pudo abrir el curso. Inténtalo de nuevo."
        }
      />
    );
  }
  const action = updateCourseAction.bind(
    null,
    course.id,
    courseRevision(course),
  );
  return (
    <>
      <CourseForm
        key={course.id + ":" + courseRevision(course)}
        mode="edit"
        initialImage={{
          src: imageUrl(course.id, course.image_path),
          alt: course.image_alt ?? "",
        }}
        action={action}
        initialValues={{
          title: course.title,
          slug: course.slug,
          category: course.category ?? "",
          level: course.level ?? "",
          description: course.description ?? "",
          syllabus: course.syllabus ?? "",
          active: course.active ? "true" : "false",
        }}
      />
      <section
        className="course-delete-entry"
        aria-labelledby="delete-course-heading"
      >
        <div>
          <h2 id="delete-course-heading">Eliminación definitiva</h2>
          <p>
            Consulta los datos relacionados y confirma el registro exacto antes
            de eliminarlo.
          </p>
        </div>
        <Button asChild variant="outline" className="text-danger">
          <Link href={"/admin/cursos/" + course.id + "/eliminar"}>
            Revisar y eliminar curso
          </Link>
        </Button>
      </section>
    </>
  );
}
export default function EditCoursePage(
  props: PageProps<"/admin/cursos/[id]/editar">,
) {
  return (
    <>
      <PageHeading
        title="Editar curso"
        description="Actualiza los datos del catálogo. Los cambios se guardan en Supabase DEV."
      />
      <Suspense fallback={<CourseLoading />}>
        <EditCourseContent {...props} />
      </Suspense>
    </>
  );
}
