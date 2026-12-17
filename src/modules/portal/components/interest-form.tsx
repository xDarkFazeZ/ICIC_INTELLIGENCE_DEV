"use client";
import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Field, fieldProps } from "./request-fields";
import { submitPortalInterest } from "../server/actions";
import type { PortalFormState } from "../types";
export function InterestForm({
  requestId,
  options,
  selectedId,
}: {
  requestId: string;
  options: { id: string; title: string }[];
  selectedId?: string;
}) {
  const [state, action, pending] = useActionState<PortalFormState, FormData>(
    submitPortalInterest,
    {},
  );
  const status = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.accepted) status.current?.focus();
    else if (state.message) {
      const first = Object.keys(state.errors ?? {})[0];
      if (first)
        (
          form.current?.elements.namedItem(first) as HTMLElement | null
        )?.focus();
      else status.current?.focus();
    }
  }, [state]);
  if (state.accepted)
    return (
      <Card className="space-y-4">
        <h2
          ref={status}
          tabIndex={-1}
          className="text-xl font-semibold outline-none"
        >
          Recibimos tu solicitud de interés
        </h2>
        <p role="status" className="text-sm leading-7 text-muted">
          El equipo revisará tus datos y dará seguimiento a la actividad que
          elegiste. Este registro no confirma una inscripción ni reserva un
          lugar.
        </p>
        <Link className="text-sm text-primary underline" href="/cursos">
          Volver al catálogo
        </Link>
      </Card>
    );
  const errors = state.errors ?? {};
  const prefix = requestId + "-";
  return (
    <Card>
      <h2
        ref={status}
        tabIndex={-1}
        className="text-xl font-semibold outline-none"
      >
        Registrar mi interés
      </h2>
      <p className="mt-3 text-sm leading-6 text-muted">
        Deja tus datos para que el equipo te contacte sobre esta actividad. No
        se realiza ningún cobro.
      </p>
      <form
        ref={form}
        action={action}
        noValidate
        className="mt-6 space-y-5"
        aria-label="Registro de interés"
      >
        <input type="hidden" name="request_id" value={requestId} />
        {state.message && (
          <p
            role="alert"
            className="rounded-md bg-amber-50 p-3 text-sm text-amber-900"
          >
            {state.message}
          </p>
        )}
        <Field
          prefix={prefix}
          name="edition_id"
          label="Actividad y edición"
          error={errors.edition_id}
        >
          <Select
            {...fieldProps("edition_id", errors, prefix)}
            defaultValue={state.values?.edition_id ?? selectedId ?? ""}
            required
          >
            <option value="">Selecciona una actividad</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          prefix={prefix}
          name="full_name"
          label="Nombre completo"
          error={errors.full_name}
        >
          <Input
            {...fieldProps("full_name", errors, prefix)}
            autoComplete="name"
            maxLength={160}
            defaultValue={state.values?.full_name ?? ""}
            required
          />
        </Field>
        <p className="text-xs text-muted">
          Indica al menos un medio de contacto.
        </p>
        <Field
          prefix={prefix}
          name="email"
          label="Correo electrónico"
          error={errors.email}
        >
          <Input
            {...fieldProps("email", errors, prefix)}
            type="email"
            autoComplete="email"
            maxLength={254}
            defaultValue={state.values?.email ?? ""}
          />
        </Field>
        <Field
          prefix={prefix}
          name="phone_e164"
          label="Teléfono"
          error={errors.phone_e164}
        >
          <Input
            {...fieldProps("phone_e164", errors, prefix)}
            type="tel"
            autoComplete="tel"
            maxLength={30}
            placeholder="10 dígitos o prefijo internacional"
            defaultValue={state.values?.phone_e164 ?? ""}
          />
        </Field>
        <Field
          prefix={prefix}
          name="notes"
          label="Comentarios (opcional)"
          error={errors.notes}
        >
          <Textarea
            {...fieldProps("notes", errors, prefix)}
            maxLength={1800}
            defaultValue={state.values?.notes ?? ""}
          />
        </Field>
        <div>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input
              {...fieldProps("contact_intent", errors, prefix)}
              type="checkbox"
              className="mt-1 size-4 shrink-0"
              defaultChecked={state.values?.contact_intent === "on"}
              required
            />
            Solicito que ICIC me contacte para dar seguimiento a esta
            capacitación.
          </label>
          {errors.contact_intent && (
            <p
              id={prefix + "contact_intent-error"}
              className="mt-2 text-xs text-primary"
            >
              {errors.contact_intent}
            </p>
          )}
        </div>
        <Button
          disabled={pending || !options.length}
          type="submit"
          className="w-full"
        >
          {pending ? "Guardando solicitud…" : "Enviar mi interés"}
        </Button>
      </form>
    </Card>
  );
}
