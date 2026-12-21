import { unstable_rethrow } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import { CourseForm } from "@/modules/courses/components/course-form";
import { CourseLoading } from "@/modules/courses/components/course-loading";
import { CourseProblem } from "@/modules/courses/components/course-problem";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { getCourseService } from "@/modules/courses/server/context";
import { createCourseAction } from "@/modules/courses/server/actions";
import { courseIdSchema } from "@/modules/courses/schemas/course";

export const metadata: Metadata = { title: "Nuevo curso" };
async function CreateCourseContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const returnInterestId = courseIdSchema.safeParse(params.solicitud).success
    ? (params.solicitud as string)
    : undefined;
  try {
    await getCourseService();
  } catch (error) {
    unstable_rethrow(error);
    return (
      <CourseProblem
        message={
          error instanceof PrototypeAccessError
            ? error.message
            : "No se pudo cargar el formulario. Intenta de nuevo."
        }
      />
    );
  }
  return (
    <CourseForm
      mode="create"
      action={createCourseAction}
      returnInterestId={returnInterestId}
    />
  );
}
export default function NewCoursePage({
  searchParams,
}: PageProps<"/admin/cursos/nuevo">) {
  return (
    <>
      <PageHeading
        title="Nuevo curso"
        description="Agrega una capacitación al catálogo permanente."
      />
      <Suspense fallback={<CourseLoading />}>
        <CreateCourseContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
