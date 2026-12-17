import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import {
  EditionList,
  EditionLoading,
} from "@/modules/editions/components/views";
export const metadata: Metadata = { title: "Ediciones de cursos" };
export default function Page({ searchParams }: PageProps<"/admin/ediciones">) {
  return (
    <>
      <PageHeading
        title="Ediciones de cursos"
        description="Programa otro grupo del mismo curso y conserva cada periodo por separado."
        action={
          <Button asChild>
            <Link href="/admin/ediciones/nueva">Nueva edición</Link>
          </Button>
        }
      />
      <Suspense fallback={<EditionLoading />}>
        <EditionList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
