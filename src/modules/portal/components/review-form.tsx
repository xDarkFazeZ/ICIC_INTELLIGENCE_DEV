"use client";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Person } from "@/modules/interests/types";
import { resolvePortalInterest } from "../server/actions";
import type { PortalFormState } from "../types";
function sameContact(person: Person, email: string, phone: string) {
  const mail = !!email && person.email?.toLowerCase() === email.toLowerCase();
  const tel = !!phone && person.phone_e164 === phone;
  return mail && tel ? "Coinciden el correo y el teléfono." : mail ? "Coincide el correo." : tel ? "Coincide el teléfono." : "";
}
export function PortalReviewForm({
  requestId,
  email,
  phone,
  matches,
}: {
  requestId: string;
  email: string;
  phone: string;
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
          ¿Quién envió esta solicitud?
        </legend>
        <p className="text-sm text-muted-foreground">
          El correo o el teléfono ya está registrado. Confirma si es la misma persona para no duplicarla.
        </p>
        <RadioGroup name="person_id" aria-label="Persona de la solicitud" required disabled={pending}>
          {matches.map((p) => (
            <div key={p.id} className="text-sm">
              <label className="flex items-start gap-3">
                <RadioGroupItem value={p.id} className="mt-1" />
                <span>
                  <strong className="font-semibold">Es {p.full_name}, que ya está en el sistema</strong>
                  <span className="mt-1 block text-muted-foreground">
                    {p.email ?? "Sin correo"}, {p.phone_e164 ?? "sin teléfono"}.{" "}
                    {sameContact(p, email, phone)}
                  </span>
                  <span className="mt-1 block">Se agrega a su ficha actual. Su nombre, su contacto y sus otros cursos no cambian.</span>
                </span>
              </label>
              <Link
                href={"/admin/solicitudes/nueva?persona=" + p.id}
                className="text-link mt-2 ml-7 inline-block"
              >
                Ver sus datos
              </Link>
            </div>
          ))}
          <label className="flex items-start gap-3 text-sm leading-6">
            <RadioGroupItem value="new" className="mt-1" />
            <span>
              <strong className="font-semibold">Es otra persona</strong>
              <span className="block">
                Usa el mismo correo o teléfono, por ejemplo un familiar o alguien de su empresa. Se crea una ficha nueva.
              </span>
            </span>
          </label>
        </RadioGroup>
      </fieldset>
      {state.message && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Resolver solicitud"}
      </Button>
    </form>
  );
}
