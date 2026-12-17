import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import { EditionLoading } from "@/modules/editions/components/views";
import { EditionDeleteReview } from "@/modules/editions/components/edition-delete-review";

export const metadata: Metadata = { title: "Eliminar edición" };

async function Review({ params }: PageProps<"/admin/ediciones/[id]/eliminar">) {
  return <EditionDeleteReview id={(await params).id} />;
}

export default function DeleteEditionPage(
  props: PageProps<"/admin/ediciones/[id]/eliminar">,
) {
  return (
    <>
      <PageHeading
        title="Eliminar edición"
        description="Revisa sus relaciones y el contenido que se quitará antes de confirmar."
      />
      <Suspense fallback={<EditionLoading />}>
        <Review {...props} />
      </Suspense>
    </>
  );
}
