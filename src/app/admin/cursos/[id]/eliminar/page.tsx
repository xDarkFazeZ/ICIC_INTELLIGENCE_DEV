import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import { CourseLoading } from "@/modules/courses/components/course-loading";
import { CourseDeleteReview } from "@/modules/courses/components/course-delete-review";
export const metadata: Metadata = { title: "Eliminar curso" };
async function Review({ params }: PageProps<"/admin/cursos/[id]/eliminar">) {
  return <CourseDeleteReview id={(await params).id} />;
}
export default function DeleteCoursePage(
  props: PageProps<"/admin/cursos/[id]/eliminar">,
) {
  return (
    <>
      <PageHeading
        title="Eliminar curso"
        description="Revisa los datos del registro antes de confirmar el borrado definitivo."
      />
      <Suspense fallback={<CourseLoading />}>
        <Review {...props} />
      </Suspense>
    </>
  );
}
