import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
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
        description="El catálogo guarda los datos de cada curso. Las ediciones reúnen fechas, grupo y tarifas."
        action={
          <Button asChild>
            <Link href="/admin/cursos/nuevo">
              <Plus aria-hidden="true" />
              Nuevo curso
            </Link>
          </Button>
        }
      />
      <nav aria-label="Cursos y ediciones" className="mb-5 flex gap-5 border-b border-border text-sm font-semibold">
        <Link className="border-b-2 border-primary py-3 text-primary" aria-current="page" href="/admin/cursos">Catálogo</Link>
        <Link className="py-3" href="/admin/ediciones">Ediciones</Link>
      </nav>
      <Suspense fallback={<CourseLoading />}>
        <CourseListContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
