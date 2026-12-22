import { Suspense } from "react";
import { PublicShell } from "@/components/portal/public-shell";
import "@/components/portal/portal.css";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="public-portal p-8 text-sm text-muted-foreground">
          Cargando portal de capacitación…
        </div>
      }
    >
      <PublicShell>{children}</PublicShell>
    </Suspense>
  );
}
