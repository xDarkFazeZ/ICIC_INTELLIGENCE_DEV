"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardContent, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { mxn, priceQuote } from "@/modules/editions/pricing";
import type { EditionPrice } from "@/modules/editions/types";
import { priceTypeLabel } from "../presentation";
import { submitPortalRegistration } from "../server/actions";
import type { RegistrationState } from "../types";
import { Field, fieldProps } from "./request-fields";
import { RegistrationReceipt } from "./registration-receipt";

const quote = (price: EditionPrice, invoice: boolean) =>
  priceQuote(
    {
      ...price,
      base_amount: String(price.base_amount),
      tax_amount: String(price.tax_amount),
      invoice_tax_rate: String(price.invoice_tax_rate),
    },
    invoice,
  );

function Options({ prefix, name, legend, value, onChange, options, error }: {
  prefix: string;
  name: string;
  legend: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; detail?: string }[];
  error?: string;
}) {
  const id = prefix + name;
  return (
    <fieldset className="registration-options">
      <legend id={id + "-label"}>{legend}</legend>
      <RadioGroup
        id={id}
        tabIndex={-1}
        value={value}
        onValueChange={onChange}
        aria-labelledby={id + "-label"}
        aria-describedby={error ? id + "-error" : undefined}
        aria-invalid={!!error}
      >
        {options.map((option) => (
          <label key={option.value}>
            <RadioGroupItem value={option.value} />
            <span>{option.label}</span>
            {option.detail && <span className="option-detail">{option.detail}</span>}
          </label>
        ))}
      </RadioGroup>
      <input type="hidden" name={name} value={value} />
      {error && <p id={id + "-error"} className="field-error">{error}</p>}
    </fieldset>
  );
}

export function RegistrationForm({ requestId, editionId, course, title, prices, anchorId }: {
  requestId: string;
  editionId: string;
  course: string;
  title: string;
  prices: EditionPrice[];
  anchorId: string;
}) {
  const [state, action, pending] = useActionState<RegistrationState, FormData>(
    submitPortalRegistration,
    {},
  );
  const [priceId, setPriceId] = useState(() => {
    // Sin costo no hay tarifa que elegir: se registra como público general.
    const single = prices.length === 1 || prices.every((item) => quote(item, false).total === 0);
    return single ? (prices.find((item) => item.price_type === "publico") ?? prices[0]).id : "";
  });
  const [invoice, setInvoice] = useState("false");
  const [method, setMethod] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const prefix = requestId + "-";
  useEffect(() => {
    if (state.receipt) heading.current?.focus();
    else if (state.message) {
      const first = Object.keys(state.errors ?? {})[0];
      const target = first ? document.getElementById(requestId + "-" + first) : null;
      (target ?? heading.current)?.focus();
    }
  }, [state, requestId]);

  // Con action={...} React reinicia el formulario al responder y se perderían la tarifa y el método.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  if (state.receipt)
    return <RegistrationReceipt anchorId={anchorId} heading={heading} course={course} title={title} receipt={state.receipt} />;

  const errors = state.errors ?? {};
  const price = prices.find((item) => item.id === priceId);
  const total = price && quote(price, invoice === "true");
  const free = total?.total === 0;
  const costs = prices.some((item) => quote(item, false).total > 0);
  const affiliate = price?.price_type === "afiliado";
  const fecap = method === "fecap" && total?.total !== 0;
  const emailField = (
    <Field prefix={prefix} name="email" label="Correo electrónico" error={errors.email}>
      <Input {...fieldProps("email", errors, prefix)} type="email" autoComplete="email" maxLength={254}
        defaultValue={state.values?.email ?? ""} />
    </Field>
  );
  const phoneField = (
    <Field prefix={prefix} name="phone_e164" label={free ? "Teléfono celular" : "Teléfono"} error={errors.phone_e164}>
      <Input {...fieldProps("phone_e164", errors, prefix)} type="tel" autoComplete="tel" maxLength={30}
        placeholder="Ej. 449 123 4567" defaultValue={state.values?.phone_e164 ?? ""} />
    </Field>
  );
  return (
    <Card id={anchorId} tabIndex={-1} className="portal-interest-card" aria-labelledby={prefix + "form-title"}>
      <CardHeader>
        <h2 id={prefix + "form-title"} ref={heading} tabIndex={-1} className="text-xl font-semibold outline-none">
          Inscribirme
        </h2>
        <CardDescription className="leading-6">
          {costs ? "Recibes un folio al terminar. Puedes pagar ahora o después." : "Es sin costo. Solo necesitamos tus datos."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form method="post" onSubmit={submit} noValidate className="space-y-5" aria-label="Inscripción" aria-busy={pending}>
          <input type="hidden" name="request_id" value={requestId} />
          <input type="hidden" name="edition_id" value={editionId} />
          <input type="hidden" name="expected" value={total?.total ?? 0} />
          {state.message && <p role="alert" className="notice notice-error">{state.message}</p>}
          <Field prefix={prefix} name="full_name" label={costs ? "Nombre completo de quien asistirá" : "Nombre completo"} error={errors.full_name}>
            <Input {...fieldProps("full_name", errors, prefix)} autoComplete="name" maxLength={160}
              defaultValue={state.values?.full_name ?? ""} required />
          </Field>
          {!costs && (
            <Field prefix={prefix} name="billing_name" error={errors.billing_name}
              label={affiliate ? "Empresa afiliada a la CMIC" : "Empresa (si aplica)"}>
              <Input {...fieldProps("billing_name", errors, prefix)} autoComplete="organization" maxLength={160}
                defaultValue={state.values?.billing_name ?? ""} />
            </Field>
          )}
          <fieldset className="contact-methods">
            <legend>¿Cómo te contactamos?</legend>
            {!free && <p className="field-help">Escribe tu correo, tu teléfono o ambos.</p>}
            <div className="contact-fields">
              {free ? <>{phoneField}{emailField}</> : <>{emailField}{phoneField}</>}
            </div>
          </fieldset>
          {costs ? <Options prefix={prefix} name="price_id" legend="¿Qué tarifa te corresponde?" value={priceId}
            onChange={setPriceId} error={errors.price_id}
            options={prices.map((item) => {
              const amount = quote(item, false).total;
              return { value: item.id, label: priceTypeLabel(item.price_type), detail: amount ? mxn(amount) : "Sin costo" };
            })} /> : <input type="hidden" name="price_id" value={priceId} />}
          {!free ? (
            <>
              <Options prefix={prefix} name="method" legend="¿Cómo quieres pagar?" value={method}
                onChange={setMethod} error={errors.method}
                options={[
                  { value: "transferencia", label: "Transferencia" },
                  { value: "efectivo", label: "Efectivo en oficinas" },
                  { value: "fecap", label: "Saldo FECAP de una empresa" },
                ]} />
              <Options prefix={prefix} name="invoice" legend="¿Necesitas factura?" value={invoice}
                onChange={setInvoice} error={errors.invoice}
                options={[{ value: "false", label: "No" }, { value: "true", label: "Sí" }]} />
            </>
          ) : (
            <>
              <input type="hidden" name="method" value="" />
              <input type="hidden" name="invoice" value="false" />
            </>
          )}
          {costs && (affiliate || fecap) && (
            <div className="space-y-4">
              <Field prefix={prefix} name="billing_name" error={errors.billing_name}
                label={fecap ? "Razón social, o nombre si es persona física" : "Empresa afiliada a la CMIC"}>
                <Input {...fieldProps("billing_name", errors, prefix)} autoComplete="organization" maxLength={160}
                  defaultValue={state.values?.billing_name ?? ""} />
              </Field>
              {!free && <Field prefix={prefix} name="billing_rfc" label={fecap ? "RFC de la empresa o persona física" : "RFC (opcional)"} error={errors.billing_rfc}>
                <Input {...fieldProps("billing_rfc", errors, prefix)} autoComplete="off" autoCapitalize="characters"
                  spellCheck={false} maxLength={20} defaultValue={state.values?.billing_rfc ?? ""} />
              </Field>}
              <p className="field-help">
                {fecap ? "Al terminar podrás descargar la carta FECAP para llenarla y enviarla firmada." : "El equipo verifica la afiliación."}
              </p>
            </div>
          )}
          <div className="registration-total" aria-live="polite">
            <span>Total</span>
            <strong>{total ? (total.total ? mxn(total.total) + " MXN" : "Sin costo") : "Elige tu tarifa"}</strong>
            {!!total?.tax && <span>Incluye {mxn(total.tax)} de IVA</span>}
          </div>
          <div>
            <label className="portal-consent">
              <Checkbox key={state.values?.contact_intent ?? "initial"} {...fieldProps("contact_intent", errors, prefix)}
                defaultChecked={state.values?.contact_intent === "on"} required />
              Acepto que ICIC me contacte para dar seguimiento a mi inscripción.
            </label>
            {errors.contact_intent && (
              <p id={prefix + "contact_intent-error"} className="field-error">{errors.contact_intent}</p>
            )}
          </div>
          <Button disabled={pending} type="submit" className="w-full">
            {pending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
            {pending ? "Enviando…" : costs ? "Enviar inscripción" : "Inscribirme"}
          </Button>
          <p className="field-help">
            ¿Solo tienes dudas? <Link href="/solicitudes" className="underline">Pide información</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
