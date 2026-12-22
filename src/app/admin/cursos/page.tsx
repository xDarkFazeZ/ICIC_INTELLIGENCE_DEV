import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeading } from "@/components/ui/page-heading";
import { Button } from "@/components/ui/button";
import { CourseListContent } from "@/modules/courses/components/course-list";
import { CourseLoading } from "@/modules/courses/components/course-loading";

export const metadata: Metadata = { title: "Cursos y ediciones" };
export default function CoursesPage({
  searchParams,
}: PageProps<"/admin/cursos">) {
  return (
    <>
      <PageHeading
        title="Cursos y ediciones"
        action={
          <Button asChild>
            <Link href="/admin/cursos/nuevo">
              Nuevo curso
            </Link>
          </Button>
        }
      />
      <nav aria-label="Cursos y ediciones" className="view-tabs">
        <Link aria-current="page" href="/admin/cursos">Catálogo</Link>
        <Link href="/admin/ediciones">Ediciones</Link>
      </nav>
      <Suspense fallback={<CourseLoading />}>
        <CourseListContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
