import type { Metadata } from "next";
import { CourseCatalog } from "@/modules/portal/components/course-catalog";

export const metadata: Metadata = { title: "Capacitaciones" };
export default function CoursesPage() {
  return <CourseCatalog />;
}
