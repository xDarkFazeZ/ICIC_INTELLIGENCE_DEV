import { Suspense } from "react";
import type { Metadata } from "next";
import { Tracking } from "@/modules/portal/components/tracking";

export const metadata: Metadata = {
  title: "Mi inscripción",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Page({ params }: PageProps<"/mi-inscripcion/[token]">) {
  return (
    <section className="portal-follow">
      <Suspense fallback={<p role="status">Consultando tu inscripción…</p>}>
        <Tracking params={params} />
      </Suspense>
    </section>
  );
}
