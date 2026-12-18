"use client";
import { Checkbox } from "@/components/ui/checkbox";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { CourseOption } from "@/modules/interests/types";
import type { EditionItem, PriceInput, SessionInput } from "../types";
import { ProgramEditor, priceTypes } from "./program-editor";
import { sessionLocal } from "../program";
import { saveEditionAction } from "../server/actions";
export function EditionForm({
  id,
  courses,
  edition,
  courseId = "",
  period = "",
}: {
  id: string;
  courses: CourseOption[];
  edition?: EditionItem;
  courseId?: string;
  period?: string;
}) {
  const [state, action, pending] = useActionState(saveEditionAction, {});
  const [values, setValues] = useState<Record<string, string>>({
    course_id: edition?.course_id ?? courseId,
    label: edition?.label ?? "",
    period_month: edition?.period_month?.slice(0, 7) ?? period,
    origin: edition?.origin ?? "institucional",
    status: edition?.status ?? "borrador",
    start_date: edition?.start_date ?? "",
    end_date: edition?.end_date ?? "",
    modality: edition?.modality ?? "",
    location: edition?.location ?? "",
    syllabus: edition?.syllabus ?? "",
    min_participants: String(edition?.min_participants ?? 1),
    capacity:
      edition?.capacity === null || !edition ? "" : String(edition.capacity),
    activity_type: edition?.activity_type ?? "curso",
    facilitator_name: edition?.facilitator_name ?? "",
    facilitator_role: edition?.facilitator_role ?? "instructor",
    facilitator_status: edition?.facilitator_status ?? "pendiente",
    syllabus_delivery: edition?.syllabus_delivery ?? "individual",
    notes: edition?.notes ?? "",
    public_base: edition?.public_base ?? "",
    public_tax: edition?.public_tax ?? "",
  });
  const [locationConfirmed, setLocationConfirmed] = useState(
    edition?.location_confirmed ?? false,
  );
  const [prices, setPrices] = useState<PriceInput[]>(() =>
    priceTypes.map(([type]) => {
      const p = edition?.prices.find((x) => x.price_type === type);
      return {
        price_type: type,
        base_amount: p ? String(p.base_amount) : "",
        tax_amount: p ? String(p.tax_amount) : "0",
        tax_mode: p?.tax_mode ?? "fixed",
        invoice_tax_rate: p ? String(p.invoice_tax_rate) : "0",
      };
    }),
  );
  const [sessions, setSessions] = useState<SessionInput[]>(
    () =>
      edition?.sessions.map((s) => ({
        id: s.id,
        starts_local: sessionLocal(s.starts_at),
        ends_local: sessionLocal(s.ends_at),
      })) ?? [],
  );
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.message) {
      const first = Object.keys(state.fieldErrors ?? {})[0];
      (first
        ? document.getElementById("edition-" + first)
        : summary.current
      )?.focus();
    }
  }, [state]);
  const change = (key: string, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));
  function field(
    name: string,
    label: string,
    type = "text",
    maxLength = 160,
    required = false,
  ) {
    const error = state.fieldErrors?.[name];
    const id = "edition-" + name;
    const props = {
      id,
      name,
      value: values[name],
      required,
      maxLength,
      "aria-invalid": !!error,
      "aria-describedby": error ? id + "-error" : undefined,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => change(name, e.target.value),
    };
    return (
      <div
        className={"space-y-2" + (type === "textarea" ? " md:col-span-2" : "")}
      >
        <label className="block text-sm font-medium" htmlFor={id}>
          {label}
          {required ? " *" : ""}
        </label>
        {type === "textarea" ? (
          <Textarea {...props} rows={3} />
        ) : (
          <Input
            {...props}
            type={type}
            min={
              type === "number" ? 1 : type === "month" ? "2000-01" : undefined
            }
            max={
              type === "number"
                ? 10000
                : type === "month"
                  ? "2099-12"
                  : undefined
            }
          />
        )}{" "}
        {error && (
          <p id={id + "-error"} className="text-sm text-primary">
            {error}
          </p>
        )}
      </div>
    );
  }
  function select(name: string, label: string, options: [string, string][]) {
    const error = state.fieldErrors?.[name];
    return (
      <div className="space-y-2">
        <label
          className="block text-sm font-medium"
          htmlFor={"edition-" + name}
        >
          {label} *
        </label>
        <Select
          id={"edition-" + name}
          name={name}
          value={values[name]}
          aria-invalid={!!error}
          aria-describedby={error ? "edition-" + name + "-error" : undefined}
          onChange={(e) => change(name, e.target.value)}
        >
          {options.map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </Select>
        {error && (
          <p id={"edition-" + name + "-error"} className="text-sm text-primary">
            {error}
          </p>
        )}
      </div>
    );
  }
  return (
    <Card className="record-surface">
      <div className="record-heading">
        <h2 className="text-lg font-semibold">Datos de la edición</h2>
        <p className="text-sm leading-6 text-muted">
          El curso conserva su identidad; esta edición tiene su propio mes,
          fechas, cupo y precio. Los campos con * son obligatorios. Usa datos de
          planeación que puedes ajustar después.
        </p>
      </div>
      <form
        action={action}
        noValidate
        aria-label={edition ? "Editar edición" : "Crear edición"}
        aria-busy={pending}
        className="record-form space-y-5"
      >
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="revision" value={edition?.revision ?? 0} />
        {state.message && (
          <div
            ref={summary}
            role="alert"
            tabIndex={-1}
            className="rounded-lg bg-[#fbecef] p-4 text-sm leading-6 text-primary"
          >
            {state.message}
          </div>
        )}
        <fieldset
          disabled={pending}
          className="grid min-w-0 gap-5 md:grid-cols-2"
        >
          <legend className="sr-only">Información de la edición</legend>
          {edition ? (
            <div className="space-y-2">
              <p className="text-sm text-muted">Curso</p>
              <p className="font-medium">{edition.course_title}</p>
              <p className="text-xs text-muted">
                Catálogo:{" "}
                {edition.course_active === null
                  ? "No disponible"
                  : edition.course_active
                    ? "Activo"
                    : "Inactivo"}
                . Se administra desde Catálogo de cursos.
              </p>
              <input type="hidden" name="course_id" value={edition.course_id} />
            </div>
          ) : (
            select("course_id", "Curso del catálogo", [
              ["", "Selecciona un curso"],
              ...courses.map(
                (c) =>
                  [c.id, c.title + (c.active ? "" : " (inactivo)")] as [
                    string,
                    string,
                  ],
              ),
            ])
          )}
          {field("label", "Nombre del grupo", "text", 120, true)}
          {field("period_month", "Periodo de la edición", "month", 7, true)}
          {select("origin", "Origen", [
            ["institucional", "Iniciativa institucional / gerencia"],
            ["demanda", "Demanda de interesados"],
          ])}
          {select("status", "Estado", [
            ["borrador", "Borrador / en planeación"],
            ["finalizada", "Finalizada (registro histórico)"],
            ["cancelada", "Cancelada"],
          ])}
          {select("modality", "Modalidad", [
            ["", "Sin definir"],
            ["presencial", "Presencial"],
            ["virtual", "Virtual"],
            ["hibrida", "Híbrida"],
          ])}
          {field("start_date", "Fecha de inicio", "date", 10)}
          {field("end_date", "Fecha de fin", "date", 10)}
          {field(
            "min_participants",
            "Mínimo de participantes",
            "number",
            5,
            true,
          )}
          {field("capacity", "Cupo máximo", "number", 5)}
          <p className="text-xs leading-6 text-muted md:col-span-2">
            El cupo máximo puede quedar vacío mientras la edición esté en
            planeación. El mínimo indica cuántas personas se requieren para
            abrir el grupo.
          </p>
          {select("activity_type", "Actividad", [
            ["curso", "Curso"],
            ["charla", "Charla"],
          ])}
          {select("facilitator_role", "Responsable", [
            ["instructor", "Instructor"],
            ["ponentes", "Ponentes"],
          ])}
          {field("facilitator_name", "Instructor o ponentes", "text", 160)}
          {select("facilitator_status", "Confirmación del responsable", [
            ["pendiente", "Por confirmar"],
            ["propuesto", "Propuesto, por confirmar"],
            ["confirmado", "Confirmado"],
          ])}
          {field("location", "Ubicación o enlace", "text", 300)}
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <Checkbox
              name="location_confirmed"
              checked={locationConfirmed}
              onCheckedChange={(checked) =>
                setLocationConfirmed(checked === true)
              }
              className="size-4"
            />
            Ubicación confirmada
          </label>
          <ProgramEditor
            period={values.period_month}
            startDate={values.start_date}
            endDate={values.end_date}
            onGenerated={(next) => {
              setSessions(next);
              const first = next[0].starts_local.slice(0, 10);
              const last = next.reduce(
                (end, s) =>
                  s.ends_local.slice(0, 10) > end
                    ? s.ends_local.slice(0, 10)
                    : end,
                first,
              );
              setValues((current) => ({
                ...current,
                start_date:
                  current.start_date && current.start_date < first
                    ? current.start_date
                    : first,
                end_date:
                  current.end_date && current.end_date > last
                    ? current.end_date
                    : last,
              }));
            }}
            prices={prices}
            onPrices={setPrices}
            sessions={sessions}
            onSessions={setSessions}
            errors={state.fieldErrors}
          />
          <p className="text-xs leading-6 text-muted md:col-span-2">
            Deja el precio vacío si está por definir. Captura 0 si será
            gratuito. El impuesto se captura como importe, sin asumir una tasa.
            Una edición finalizada requiere fechas y no puede terminar en el
            futuro.
          </p>
          {select("syllabus_delivery", "Entrega del temario", [
            ["individual", "Se compartirá individualmente"],
            ["incluido", "Incluir en la edición"],
            ["pendiente", "Por definir"],
          ])}
          {values.syllabus_delivery === "individual" ? (
            <input type="hidden" name="syllabus" value={values.syllabus} />
          ) : (
            field("syllabus", "Temario de esta edición", "textarea", 12000)
          )}
          {field("notes", "Notas de planeación o cierre", "textarea", 2000)}
        </fieldset>
        <p className="text-xs leading-6 text-muted">
          Este formulario permite planeación y registro histórico. La
          publicación de oferta requiere confirmar las condiciones y validar los
          recursos. Una edición finalizada no modifica pagos, asistencia ni
          inscripciones.
        </p>
        <div className="form-actions">
          <Button type="submit" disabled={pending}>
            {pending
              ? "Guardando…"
              : edition
                ? "Guardar cambios"
                : "Crear edición"}
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/ediciones">Volver a ediciones</Link>
          </Button>
        </div>
      </form>
    </Card>
  );
}
