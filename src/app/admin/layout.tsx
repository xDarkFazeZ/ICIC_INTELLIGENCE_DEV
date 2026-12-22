import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/supabase/server";

async function PrivatePanel({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return <AdminShell>{children}</AdminShell>;
}

export default function AdminLayout(props: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Verificando acceso…</p>}>
      <PrivatePanel {...props} />
    </Suspense>
  );
}
