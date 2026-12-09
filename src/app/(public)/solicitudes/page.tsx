import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
import { Card } from "@/components/ui/card";
import { InterestForm } from "@/modules/portal/components/interest-form";

export const metadata: Metadata = { title: "Solicitar capacitación" };
export default function InterestPage() {
  return (
    <>
      <PageHeading
        title="¿Qué capacitación necesitas?"
        description="Cuéntanos qué te interesa. Prueba una solicitud individual o para tu empresa."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <InterestForm />
        <Card>
          <h2 className="text-xl font-semibold">Tu solicitud cuenta</h2>
          <p className="mt-3 text-sm leading-7 text-muted">
            Así funcionará el seguimiento cuando conectemos el portal:
          </p>
          <ol className="mt-5 space-y-5">
            {[
              "Registramos tu interés y preferencias",
              "Revisamos la oferta y la demanda del curso",
              "Te avisamos cuando haya una opción disponible",
            ].map((step, index) => (
              <li key={step} className="flex gap-3 text-sm leading-6">
                <span className="font-mono text-info">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="mt-6 flex items-start gap-2 border-t border-border pt-5 text-sm leading-6 text-success">
            <CheckCircle2 className="mt-1 size-4 shrink-0" aria-hidden="true" />
            No representa una inscripción ni obliga a pagar.
          </p>
        </Card>
      </div>
    </>
  );
}
