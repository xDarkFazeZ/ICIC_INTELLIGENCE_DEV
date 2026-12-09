import type { Metadata } from "next";
import { ModuleOverview } from "@/components/admin/module-overview";

export const metadata: Metadata = { title: "Reportes" };

export default function Page() {
  return <ModuleOverview slug="reportes" />;
}
