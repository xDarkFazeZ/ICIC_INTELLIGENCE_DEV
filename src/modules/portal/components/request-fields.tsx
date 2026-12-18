"use client";

import type { ReactNode } from "react";
import { Input, Select } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

export function Field({
  name,
  label,
  error,
  children,
  prefix = "",
}: {
  name: string;
  label: string;
  error?: string;
  children: ReactNode;
  prefix?: string;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={prefix + name} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p
          id={prefix + name + "-error"}
          className="text-xs leading-5 text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
export function fieldProps(
  name: string,
  errors: Record<string, string>,
  prefix = "",
) {
  return {
    id: prefix + name,
    name,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? prefix + name + "-error" : undefined,
  };
}
export function ContactFields({
  customerType,
  onTypeChange,
  errors,
}: {
  customerType: string;
  onTypeChange: (value: string) => void;
  errors: Record<string, string>;
}) {
  return (
    <>
      <Field
        name="customerType"
        label="Tipo de cliente"
        error={errors.customerType}
      >
        <Select
          {...fieldProps("customerType", errors)}
          value={customerType}
          onChange={(event) => onTypeChange(event.target.value)}
        >
          <option value="individual">Individual</option>
          <option value="afiliada">Empresa afiliada</option>
          <option value="no_afiliada">Empresa no afiliada</option>
        </Select>
      </Field>
      {customerType !== "individual" && (
        <Field
          name="company"
          label="Nombre de la empresa"
          error={errors.company}
        >
          <Input
            {...fieldProps("company", errors)}
            autoComplete="organization"
            maxLength={160}
          />
        </Field>
      )}
      {customerType === "no_afiliada" && (
        <Field
          name="location"
          label="Ubicación de la empresa"
          error={errors.location}
        >
          <Input
            {...fieldProps("location", errors)}
            placeholder="Ciudad y estado"
            maxLength={160}
          />
        </Field>
      )}
      <Field
        name="fullName"
        label={
          customerType === "individual"
            ? "Nombre completo"
            : "Nombre completo del contacto o participante"
        }
        error={errors.fullName}
      >
        <Input
          {...fieldProps("fullName", errors)}
          autoComplete="name"
          placeholder="Nombre y apellidos de ejemplo"
          maxLength={120}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="email" label="Correo electrónico" error={errors.email}>
          <Input
            {...fieldProps("email", errors)}
            type="email"
            autoComplete="email"
            placeholder="persona@ejemplo.mx"
            maxLength={254}
          />
        </Field>
        <Field name="phone" label="Celular" error={errors.phone}>
          <Input
            {...fieldProps("phone", errors)}
            type="tel"
            autoComplete="tel"
            placeholder="449 000 0000"
            maxLength={25}
          />
        </Field>
      </div>
      {customerType === "individual" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            name="profession"
            label="Profesión u ocupación"
            error={errors.profession}
          >
            <Input
              {...fieldProps("profession", errors)}
              placeholder="Ej. Ingeniería civil"
              maxLength={120}
            />
          </Field>
          <Field
            name="employment"
            label="Condición laboral"
            error={errors.employment}
          >
            <Select {...fieldProps("employment", errors)} defaultValue="">
              <option value="">Selecciona una opción</option>
              <option value="independiente">Independiente</option>
              <option value="empleado">Empleado/a</option>
              <option value="otro">Otro</option>
            </Select>
          </Field>
        </div>
      )}
    </>
  );
}
export function DemoConsent({ error }: { error?: string }) {
  return (
    <div>
      <label className="flex items-start gap-3 text-xs leading-6 text-muted">
        <Checkbox
          id="demoConsent"
          name="demoConsent"
          className="mt-1.5 size-4 shrink-0 accent-primary"
          aria-invalid={!!error}
          aria-describedby={error ? "demoConsent-error" : undefined}
        />
        <span>
          Entiendo que esta es una simulación y usaré datos ficticios. No se
          enviará ni guardará información.
        </span>
      </label>
      {error && (
        <p id="demoConsent-error" className="mt-1 text-xs text-primary">
          {error}
        </p>
      )}
    </div>
  );
}
