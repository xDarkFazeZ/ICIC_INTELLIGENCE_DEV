import type { Metadata } from "next";
import { ModuleOverview } from "@/components/admin/module-overview";

export const metadata: Metadata = { title: "Catálogo de cursos" };

export default function Page() {
  return <ModuleOverview slug="cursos" />;
}
