"use client";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Person } from "@/modules/interests/types";
import { resolvePortalInterest } from "../server/actions";
import type { PortalFormState } from "../types";
export function PortalReviewForm({
  requestId,
  matches,
}: {
  requestId: string;
  matches: Person[];
}) {
  const [state, action, pending] = useActionState<PortalFormState, FormData>(
    resolvePortalInterest,
    {},
  );
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="request_id" value={requestId} />
      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-semibold">
          Confirma a quién corresponde esta solicitud
        </legend>
        <RadioGroup name="person_id" aria-label="Persona de la solicitud" required disabled={pending}>
          {matches.map((p) => (
            <div key={p.id} className="rounded border border-border p-3 text-sm">
              <label className="flex items-start gap-3">
                <RadioGroupItem value={p.id} className="mt-1" />
                <span>
                  {p.full_name}
                  <span className="mt-1 block text-muted">
                    {p.email ?? "Sin correo"} · {p.phone_e164 ?? "Sin teléfono"}
                  </span>
                </span>
              </label>
              <Link
                href={"/admin/solicitudes/nueva?persona=" + p.id}
                className="mt-2 inline-block text-xs text-primary underline"
              >
                Revisar persona en administración
              </Link>
            </div>
          ))}
          <label className="flex items-start gap-3 text-sm leading-6">
            <RadioGroupItem value="new" className="mt-1" />
            Confirmé que es otra persona que comparte el medio de contacto. Crear
            un perfil separado.
          </label>
        </RadioGroup>
      </fieldset>
      {state.message && (
        <p role="alert" className="text-sm text-primary">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Resolver y registrar interés"}
      </Button>
    </form>
  );
}
