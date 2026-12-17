import { Suspense } from "react";
import {
  CourseContent,
  PortalLoading,
} from "@/modules/portal/components/live-views";
export default function Page({ params }: PageProps<"/cursos/[slug]">) {
  return (
    <Suspense fallback={<PortalLoading />}>
      <CourseContent params={params} />
    </Suspense>
  );
}
