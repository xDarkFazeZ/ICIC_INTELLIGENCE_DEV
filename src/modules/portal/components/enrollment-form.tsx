"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { demoEnrollmentSchema, issueMessages } from "../schemas/demo-requests";
import {
  ContactFields,
  DemoConsent,
  Field,
  fieldProps,
} from "./request-fields";
import type { PublicEdition } from "../data/demo";

export function EnrollmentForm({ edition }: { edition: PublicEdition }) {
  const [customerType, setCustomerType] = useState("individual");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [complete, setComplete] = useState(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (complete) resultHeading.current?.focus();
  }, [complete]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = demoEnrollmentSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!result.success) {
      const messages = issueMessages(result.error.issues);
      setErrors(messages);
      document.getElementById(Object.keys(messages)[0])?.focus();
      return;
    }
    setErrors({});
    setComplete(true);
  }
  if (complete)
    return (
      <Card className="space-y-4">
        <CheckCircle2 className="size-9 text-success" aria-hidden="true" />
        <h2
          ref={resultHeading}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none"
        >
          Simulación de preinscripción completada
        </h2>
        <p role="status" className="text-sm leading-7 text-muted-foreground">
          Los datos son válidos para probar el formulario. No se creó una
          inscripción, no se reservó cupo y no se envió un correo.
        </p>
        <p className="text-sm leading-7 text-muted-foreground">
          En el flujo definitivo recibirás un folio y un enlace individual para
          dar seguimiento. La preinscripción quedará pendiente de revisión.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setComplete(false)}
        >
          Probar de nuevo
        </Button>
        <Link
          href="/cursos"
          className="flex items-center gap-2 text-sm text-info"
        >
          Volver al catálogo
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Card>
    );
  return (
    <Card aria-labelledby="preinscripcion-title">
      <h2 id="preinscripcion-title" className="text-2xl font-semibold">
        Solicita tu lugar
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Prueba la preinscripción para esta edición. Una solicitud no confirma un
        lugar.
      </p>
      <form
        method="post"
        onSubmit={submit}
        noValidate
        className="mt-6 space-y-5"
        aria-label="Preinscripción de demostración"
      >
        {Object.keys(errors).length > 0 && (
          <p
            role="alert"
            className="notice notice-error"
          >
            Revisa los campos señalados para continuar.
          </p>
        )}
        <ContactFields
          customerType={customerType}
          onTypeChange={setCustomerType}
          errors={errors}
        />
        {customerType !== "individual" && (
          <p className="rounded-md bg-background p-3 text-xs leading-6 text-muted-foreground">
            Este formulario simula un lugar por participante. Para grupos,
            consulta{" "}
            <Link href="/empresas" className="font-medium text-info underline">
              capacitación para empresas
            </Link>
            .
          </p>
        )}
        <Field
          name="method"
          label="Método de pago solicitado"
          error={errors.method}
        >
          <Select
            {...fieldProps("method", errors)}
            defaultValue="transferencia"
          >
            <option value="transferencia">Transferencia</option>
            <option value="efectivo">Efectivo</option>
            <option value="fecap">
              Solicitar FECAP (sujeto a autorización)
            </option>
          </Select>
        </Field>
        <DemoConsent error={errors.demoConsent} />
        <Button type="submit" className="w-full">
          Simular preinscripción
          <ArrowRight aria-hidden="true" />
        </Button>
        <p className="text-xs leading-5 text-muted-foreground">
          Edición de ejemplo: {edition.id}. La cobertura se verificará antes de una confirmación real.
        </p>
      </form>
    </Card>
  );
}
