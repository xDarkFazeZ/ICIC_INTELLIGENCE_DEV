import { Suspense } from "react";
import {
  InterestContent,
  PortalLoading,
} from "@/modules/portal/components/live-views";
export default function Page() {
  return (
    <Suspense fallback={<PortalLoading />}>
      <InterestContent />
    </Suspense>
  );
}
