import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CatalogContent,
  PortalLoading,
} from "@/modules/portal/components/live-views";
export const metadata: Metadata = { title: "Capacitaciones" };
export default function CoursesPage() {
  return (
    <Suspense fallback={<PortalLoading />}>
      <CatalogContent />
    </Suspense>
  );
}
