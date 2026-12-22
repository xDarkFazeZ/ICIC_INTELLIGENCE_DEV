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
        description="Programa otro grupo del mismo curso y conserva cada periodo por separado."
        action={
          <Button asChild>
            <Link href="/admin/ediciones/nueva">Nueva edición</Link>
          </Button>
        }
      />
      <nav aria-label="Cursos y ediciones" className="mb-5 flex gap-5 border-b border-border text-sm font-semibold">
        <Link className="py-3" href="/admin/cursos">Catálogo</Link>
        <Link className="border-b-2 border-primary py-3 text-primary" aria-current="page" href="/admin/ediciones">Ediciones</Link>
      </nav>
      <Suspense fallback={<EditionLoading />}>
        <EditionList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
