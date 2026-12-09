import type { Metadata } from "next";
import { EnrollmentDemo } from "@/modules/portal/components/enrollment-demo";

export const metadata: Metadata = { title: "Inscripción de ejemplo" };
export default function DemoEnrollmentPage() {
  return <EnrollmentDemo />;
}
