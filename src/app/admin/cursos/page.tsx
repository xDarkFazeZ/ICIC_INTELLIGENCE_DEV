import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
import { Button } from "@/components/ui/button";
import { CourseListContent } from "@/modules/courses/components/course-list";
import { CourseLoading } from "@/modules/courses/components/course-loading";

export const metadata: Metadata = { title: "Catálogo de cursos" };
export default function CoursesPage({
  searchParams,
}: PageProps<"/admin/cursos">) {
  return (
    <>
      <PageHeading
        title="Catálogo de cursos"
        description="Administra el catálogo de cursos y consulta la demanda de cada periodo."
        action={
          <Button asChild>
            <Link href="/admin/cursos/nuevo">
              <Plus aria-hidden="true" />
              Nuevo curso
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<CourseLoading />}>
        <CourseListContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
