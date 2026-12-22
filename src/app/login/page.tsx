import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { InstitutionalLogo } from "@/components/institutional-logo";
import { Card } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata = { title: "Acceso administrativo" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-[420px]">
        <Card className="p-6 sm:p-9">
          <InstitutionalLogo className="mb-7 w-32" alt="ICIC" />
          <h1 className="text-2xl font-semibold tracking-tight">Acceso administrativo</h1>
          <p className="mt-1 text-sm text-muted-foreground">ICIC Intelligence · Aguascalientes</p>
          <LoginForm />
        </Card>
        <Link href="/cursos" className="mx-auto mt-5 flex min-h-11 w-fit items-center gap-2 text-sm text-muted-foreground hover:underline">
          <ArrowLeft size={16} aria-hidden="true" /> Volver al catálogo de cursos
        </Link>
      </div>
    </main>
  );
}
