"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  ContactFields,
  DemoConsent,
  Field,
  fieldProps,
} from "./request-fields";
import { demoInterestSchema, issueMessages } from "../schemas/demo-requests";

export function InterestForm() {
  const [customerType, setCustomerType] = useState("individual");
  const [requestType, setRequestType] = useState("lugares_empresa");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [complete, setComplete] = useState(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (complete) resultHeading.current?.focus();
  }, [complete]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = demoInterestSchema.safeParse(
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
          Simulación de solicitud completada
        </h2>
        <p role="status" className="text-sm leading-7 text-muted">
          El formulario se validó correctamente. No se guardó una solicitud ni
          se envió un aviso. En la versión conectada, el equipo revisará la
          oferta y dará seguimiento a tu interés.
        </p>
        <Button
          variant="outline"
          type="button"
          onClick={() => setComplete(false)}
        >
          Probar otra solicitud
        </Button>
      </Card>
    );
  return (
    <Card aria-labelledby="solicitud-title">
      <h2 id="solicitud-title" className="text-xl font-semibold">
        Solicitud de capacitación
      </h2>
      <form
        method="post"
        onSubmit={submit}
        noValidate
        className="mt-6 space-y-5"
        aria-label="Solicitud de interés de demostración"
      >
        {Object.keys(errors).length > 0 && (
          <p
            role="alert"
            className="rounded-md bg-[#fbecef] p-3 text-sm text-primary"
          >
            Revisa los campos señalados para continuar.
          </p>
        )}
        <ContactFields
          customerType={customerType}
          onTypeChange={setCustomerType}
          errors={errors}
        />
        <Field
          name="topic"
          label="Curso o tema de interés"
          error={errors.topic}
        >
          <Input
            {...fieldProps("topic", errors)}
            placeholder="Ej. Revit avanzado"
            maxLength={160}
          />
        </Field>
        <Field
          name="preferredSchedule"
          label="Horario preferido"
          error={errors.preferredSchedule}
        >
          <Select
            {...fieldProps("preferredSchedule", errors)}
            defaultValue="Sin preferencia"
          >
            <option>Sin preferencia</option>
            <option>Matutino</option>
            <option>Vespertino</option>
            <option>Fin de semana</option>
          </Select>
        </Field>
        {customerType !== "individual" && (
          <>
            <Field
              name="requestType"
              label="Tipo de solicitud empresarial"
              error={errors.requestType}
            >
              <Select
                {...fieldProps("requestType", errors)}
                value={requestType}
                onChange={(event) => setRequestType(event.target.value)}
              >
                <option value="lugares_empresa">
                  Lugares en un curso abierto
                </option>
                <option value="cerrado_empresa">
                  Capacitación cerrada para la empresa
                </option>
              </Select>
            </Field>
            <Field
              name="participants"
              label="Número de participantes"
              error={errors.participants}
            >
              <Input
                {...fieldProps("participants", errors)}
                type="number"
                min={1}
                max={500}
                step={1}
                defaultValue={1}
              />
            </Field>
            {requestType === "cerrado_empresa" && (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    name="level"
                    label="Nivel requerido"
                    error={errors.level}
                  >
                    <Select {...fieldProps("level", errors)} defaultValue="">
                      <option value="">Selecciona el nivel</option>
                      <option>Básico</option>
                      <option>Intermedio</option>
                      <option>Avanzado</option>
                    </Select>
                  </Field>
                  <Field
                    name="hours"
                    label="Duración solicitada (horas)"
                    error={errors.hours}
                  >
                    <Input
                      {...fieldProps("hours", errors)}
                      type="number"
                      min={1}
                      max={1000}
                      step={1}
                    />
                  </Field>
                </div>
                <Field
                  name="trainingLocation"
                  label="Instalaciones o modalidad requerida"
                  error={errors.trainingLocation}
                >
                  <Input
                    {...fieldProps("trainingLocation", errors)}
                    placeholder="Ej. En la empresa, Aguascalientes"
                    maxLength={200}
                  />
                </Field>
                <Field
                  name="documents"
                  label="Documentación requerida"
                  error={errors.documents}
                >
                  <Textarea
                    {...fieldProps("documents", errors)}
                    placeholder="Indica qué documentos necesitas, o escribe Ninguno"
                    maxLength={500}
                  />
                </Field>
              </>
            )}
          </>
        )}
        <DemoConsent error={errors.demoConsent} />
        <Button type="submit" className="w-full sm:w-auto">
          Simular solicitud
          <ArrowRight aria-hidden="true" />
        </Button>
      </form>
    </Card>
  );
}
