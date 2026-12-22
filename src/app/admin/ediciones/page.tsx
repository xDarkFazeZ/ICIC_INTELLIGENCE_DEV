import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import {
  EditionList,
  EditionLoading,
} from "@/modules/editions/components/views";
export const metadata: Metadata = { title: "Cursos y ediciones" };
export default function Page({ searchParams }: PageProps<"/admin/ediciones">) {
  return (
    <>
      <PageHeading
        title="Cursos y ediciones"
        action={
          <Button asChild>
            <Link href="/admin/ediciones/nueva">Programar edición</Link>
          </Button>
        }
      />
      <nav aria-label="Cursos y ediciones" className="view-tabs">
        <Link href="/admin/cursos">Catálogo</Link>
        <Link aria-current="page" href="/admin/ediciones">Ediciones</Link>
      </nav>
      <Suspense fallback={<EditionLoading />}>
        <EditionList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
