import { Suspense } from "react";
import { PublicShell } from "@/components/portal/public-shell";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-muted">
          Cargando portal de capacitación…
        </div>
      }
    >
      <PublicShell>{children}</PublicShell>
    </Suspense>
  );
}
