"use client";
import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import {
  Card,
  CardHeader,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, fieldProps } from "./request-fields";
import { submitPortalInterest } from "../server/actions";
import type { PortalFormState } from "../types";
export function InterestForm({
  requestId,
  options,
  selectedId,
  anchorId,
}: {
  requestId: string;
  options: { id: string; title: string }[];
  selectedId?: string;
  anchorId?: string;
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
      const target = first
        ? document.getElementById(requestId + "-" + first)
        : null;
      (target ?? status.current)?.focus();
    }
  }, [state, requestId]);
  if (state.accepted)
    return (
      <Card
        id={anchorId}
        tabIndex={anchorId ? -1 : undefined}
        className="portal-interest-card"
      >
        <CardHeader>
          <h2
            ref={status}
            tabIndex={-1}
            className="text-xl font-semibold outline-none"
          >
            Recibimos tu solicitud de interés
          </h2>
          <p role="status" className="text-sm leading-7 text-muted-foreground">
            El equipo revisará tus datos y dará seguimiento a la actividad que
            elegiste. Este registro no confirma una inscripción ni reserva un
            lugar.
          </p>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/cursos">Volver al catálogo</Link>
          </Button>
        </CardContent>
      </Card>
    );
  const errors = state.errors ?? {};
  const prefix = requestId + "-";
  return (
    <Card
      id={anchorId}
      tabIndex={anchorId ? -1 : undefined}
      className="portal-interest-card"
      aria-labelledby={prefix + "form-title"}
    >
      <CardHeader>
        <h2
          id={prefix + "form-title"}
          ref={status}
          tabIndex={-1}
          className="text-xl font-semibold outline-none"
        >
          Registrar mi interés
        </h2>
        <CardDescription className="leading-6">
          ICIC te contactará para dar seguimiento a tu solicitud.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={form}
          action={action}
          noValidate
          className="space-y-5"
          aria-label="Registro de interés"
          aria-busy={pending}
        >
          <input type="hidden" name="request_id" value={requestId} />
          {state.message && (
            <p role="alert" className="notice notice-error">
              {state.message}
            </p>
          )}
          {selectedId && options.length === 1 && options[0].id === selectedId ? (
            <div className="space-y-1">
              <input type="hidden" name="edition_id" value={selectedId} />
              <p className="text-xs text-muted-foreground">Actividad y edición</p>
              <p className="text-sm font-medium wrap-anywhere">{options[0].title}</p>
              {errors.edition_id && <p role="alert" className="field-error">{errors.edition_id}</p>}
            </div>
          ) : (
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
          )}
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
          <fieldset className="contact-methods">
            <legend>¿Cómo te contactamos?</legend>
            <p className="field-help">Escribe tu correo, tu teléfono o ambos.</p>
            <div className="contact-fields">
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
                  placeholder="Ej. 449 123 4567"
                  defaultValue={state.values?.phone_e164 ?? ""}
                />
              </Field>
            </div>
          </fieldset>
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
            <label className="portal-consent">
              <Checkbox
                key={state.values?.contact_intent ?? "initial"}
                {...fieldProps("contact_intent", errors, prefix)}
                defaultChecked={state.values?.contact_intent === "on"}
                required
              />
              Solicito que ICIC me contacte para dar seguimiento a esta
              capacitación.
            </label>
            {errors.contact_intent && (
              <p
                id={prefix + "contact_intent-error"}
                className="mt-2 text-xs text-danger"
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
            {pending && (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            )}
            {pending ? "Guardando solicitud…" : "Enviar solicitud"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
