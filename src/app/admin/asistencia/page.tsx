import type { Metadata } from "next";
import { ModuleOverview } from "@/components/admin/module-overview";

export const metadata: Metadata = { title: "Participantes y asistencia" };

export default function Page() {
  return <ModuleOverview slug="asistencia" />;
}
