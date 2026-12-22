"use client";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { CourseOption, InterestFormState, Person } from "../types";
import {
  captureInterestAction,
  linkInterestAction,
  setInterestPeriodAction,
} from "../server/actions";
import { periodLabel } from "@/lib/period";
import { RegistrationFields, type RegistrationEdition } from "./registration-fields";

function useFormErrors(state: InterestFormState) {
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.message) {
      const invalid = summary.current
        ?.closest("form")
        ?.querySelector<HTMLElement>('[aria-invalid="true"]');
      (invalid ?? summary.current)?.focus();
    }
  }, [state]);
  return summary;
}
const initial = {
  period_month: "",
  full_name: "",
  email: "",
  phone_e164: "",
  profession: "",
  employment: "",
  course_id: "",
  requested_topic: "",
  preferred_schedule: "",
  preferred_level: "",
  source: "presencial",
  notes: "",
};
export function CaptureInterestForm({
  registrationEditions,
  requestId,
  person,
  courses,
  initialCourseId = "",
  initialPeriod = "",
}: {
  requestId: string;
  registrationEditions?: RegistrationEdition[];
  person: Person | null;
  courses: CourseOption[];
  initialCourseId?: string;
  initialPeriod?: string;
}) {
  const [state, action, pending] = useActionState(captureInterestAction, {});
  const [values, setValues] = useState({
    ...initial,
    course_id: initialCourseId,
    period_month: initialPeriod,
  });
  const [personId, setPersonId] = useState(person?.id ?? "");
  const [shared, setShared] = useState(false);
  const summary = useFormErrors(state);
  const field = (
    name: keyof typeof initial,
    label: string,
    maxLength: number,
    options?: {
      type?: string;
      multiline?: boolean;
      required?: boolean;
      help?: string;
    },
  ) => {
    const error = state.fieldErrors?.[name];
    const id = "interest-" + name;
    const props = {
      id,
      name,
      value: values[name],
      maxLength,
      required: options?.required,
      "aria-invalid": !!error,
      "aria-describedby": id + "-help" + (error ? " " + id + "-error" : ""),
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => setValues((v) => ({ ...v, [name]: e.target.value })),
    };
    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium" htmlFor={id}>
          {label}
          {options?.required ? " *" : ""}
        </label>
        {options?.multiline ? (
          <Textarea {...props} rows={3} />
        ) : (
          <Input {...props} type={options?.type ?? "text"} onValueChange={(value) => setValues((v) => ({ ...v, [name]: value }))} />
        )}
        <p id={id + "-help"} className="text-xs leading-5 text-muted-foreground">
          {options?.help}
        </p>
        {error && (
          <p id={id + "-error"} className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  };
  return (
    <Card className="record-surface">
      <div className="record-heading">
        <h2 className="text-lg font-semibold">Datos de la solicitud</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Los campos con * son obligatorios.
        </p>
      </div>
      <form
        action={action}
        noValidate
        aria-label={registrationEditions ? "Nueva preinscripción" : "Registrar interés individual"}
        aria-busy={pending}
        className="record-form space-y-6"
      >
        <input type="hidden" name="request_id" value={requestId} />
        {state.message && (
          <div
            ref={summary}
            role="alert"
            tabIndex={-1}
            className="notice notice-error"
          >
            {state.message}
          </div>
        )}
        <fieldset disabled={pending} className="min-w-0 space-y-6">
          <legend className="section-title mb-4">{registrationEditions ? "Alumno" : "Persona interesada"}</legend>
          {person ? (
            <>
              <input type="hidden" name="person_id" value={person.id} />
              <p className="border-y border-border py-3 text-sm leading-6">
                <strong>{person.full_name}</strong>
                <br />
                {person.phone_e164 ?? person.email ?? "Sin contacto"}
                <br />
                <Link
                  href={registrationEditions ? "/admin/inscripciones/nueva" : "/admin/solicitudes/nueva"}
                  className="text-link"
                >
                  Elegir otra persona
                </Link>
              </p>
            </>
          ) : (
            <>
              {state.matches && state.matches.length > 0 && (
                <fieldset className="space-y-3 rounded-lg border border-border p-4">
                  <legend className="px-2 text-sm font-semibold">
                    Revisa las coincidencias de contacto
                  </legend>
                  <RadioGroup
                    aria-label="Persona interesada"
                    name="person_id"
                    value={personId}
                    disabled={pending}
                    onValueChange={(id) => {
                      setPersonId(id);
                      setShared(false);
                    }}
                  >
                    {state.matches.map((p) => (
                      <label
                        key={p.id}
                        className="flex min-h-11 items-start gap-3 text-sm leading-6"
                      >
                        <RadioGroupItem className="mt-1" value={p.id} />
                        <span>
                          <strong>{p.full_name}</strong>
                          <br />
                          {p.phone_e164} {p.email}
                        </span>
                      </label>
                    ))}
                    <label className="flex min-h-11 items-center gap-3 text-sm">
                      <RadioGroupItem value="" />
                      Crear otra persona
                    </label>
                  </RadioGroup>
                  {!personId && (
                    <label className="flex min-h-11 items-start gap-3 text-sm leading-6">
                      <Checkbox
                        className="mt-1 size-4 shrink-0"
                        name="allow_shared_contact"
                        checked={shared}
                        onCheckedChange={(checked) =>
                          setShared(checked === true)
                        }
                      />
                      Confirmé que es otra persona que comparte teléfono o
                      correo.
                    </label>
                  )}
                </fieldset>
              )}
              {!state.matches?.length && (
                <input type="hidden" name="person_id" value={personId} />
              )}
              {!personId && (
                <div className="grid gap-5 md:grid-cols-2">
                  {field("full_name", "Nombre completo", 160, {
                    required: true,
                  })}
                  {field("phone_e164", "Teléfono", 25, {
                    type: "tel",
                    help: "Teléfono o correo: registra al menos uno. México: 10 dígitos; otros países: +código y número.",
                  })}
                  {field("email", "Correo electrónico", 254, { type: "email" })}
                  {field("profession", "Profesión u oficio", 160)}
                  <div className="space-y-2">
                    <label
                      htmlFor="interest-employment"
                      className="text-sm font-medium"
                    >
                      Condición laboral
                    </label>
                    <Select
                      id="interest-employment"
                      name="employment"
                      value={values.employment}
                      onValueChange={(nextValue) =>
                        setValues((v) => ({ ...v, employment: nextValue }))
                      }
                    >
                      <option value="">Sin especificar</option>
                      <option value="independiente">Independiente</option>
                      <option value="empleado">Empleado</option>
                      <option value="otro">Otro</option>
                    </Select>
                  </div>
                </div>
              )}
            </>
          )}
          <div className="space-y-5 border-t border-border pt-6">
            {registrationEditions ? <RegistrationFields editions={registrationEditions} /> : <>
            <h3 className="section-title">Curso o tema solicitado</h3>
            <div className="space-y-2">
              <label
                htmlFor="interest-course_id"
                className="block text-sm font-medium"
              >
                Curso del catálogo
              </label>
              <Select
                id="interest-course_id"
                name="course_id"
                value={values.course_id}
                onValueChange={(nextValue) =>
                  setValues((v) => ({ ...v, course_id: nextValue }))
                }
                aria-describedby="course-choice-help"
              >
                <option value="">No existe en el catálogo / tema nuevo</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                    {c.active ? "" : " (inactivo)"}
                  </option>
                ))}
              </Select>
              <p
                id="course-choice-help"
                className="text-xs leading-5 text-muted-foreground"
              >
                Si el tema es Tablaroca y aún no existe, deja esta opción y
                escríbelo abajo. Puedes buscar cursos con el filtro de esta
                página.
              </p>
            </div>
            {field(
              "requested_topic",
              values.course_id
                ? "Tema original de la consulta"
                : "¿Qué quiere aprender?",
              180,
              {
                required: !values.course_id,
                help: "Conservamos el texto original aunque después vincules un curso.",
              },
            )}
            <div className="grid gap-5 md:grid-cols-2">
              {field("period_month", "Mes solicitado", 7, {
                type: "month",
                help: "Elige el mes en que quiere tomar el curso. Déjalo vacío si aún no lo sabe; la fecha de captura no decide este periodo.",
              })}
              {field("preferred_schedule", "Horario preferido", 300)}
              {field("preferred_level", "Nivel de interés", 100)}
            </div>
            </>}
            <div className="space-y-2">
              <label htmlFor="interest-source" className="text-sm font-medium">
                Canal de la consulta *
              </label>
              <Select
                id="interest-source"
                name="source"
                required
                value={values.source}
                onValueChange={(nextValue) =>
                  setValues((v) => ({ ...v, source: nextValue }))
                }
              >
                <option value="presencial">Presencial</option>
                <option value="telefono">Teléfono</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="otro">Otro</option>
              </Select>
            </div>
            {field("notes", "Notas de la consulta", 2000, { multiline: true })}
          </div>
          <div className="flex flex-wrap gap-3 border-t border-border pt-5">
            <Button type="submit">
              {pending ? "Guardando…" : registrationEditions ? "Crear preinscripción" : "Guardar interés"}
            </Button>
            <Button asChild variant="outline">
              {registrationEditions ? <Link href="/admin/inscripciones">Volver a inscripciones</Link> : <Link href="/admin/solicitudes">Volver a interesados</Link>}
            </Button>
          </div>
        </fieldset>
      </form>
    </Card>
  );
}
export function InterestPeriodForm({
  interestId,
  period,
  editionId,
  editions,
}: {
  interestId: string;
  period: string | null;
  editionId: string | null;
  editions: {
    id: string;
    label: string | null;
    period_month: string | null;
    status: string;
  }[];
}) {
  const [state, action, pending] = useActionState(setInterestPeriodAction, {});
  const [month, setMonth] = useState(period?.slice(0, 7) ?? "");
  const [edition, setEdition] = useState(editionId ?? "");
  const summary = useFormErrors(state);
  const options = editions.filter(
    (e) =>
      (["borrador","aprobada"].includes(e.status) && e.period_month?.slice(0, 7) === month) ||
      e.id === editionId,
  );
  return (
    <Card className="is-narrow space-y-4">
      <h2 className="text-lg font-semibold">Periodo y edición del interés</h2>
      <p className="text-sm leading-6 text-muted-foreground">
        Asignar un mes agrupa las solicitudes. Vincular una edición permite dar
        seguimiento a ese grupo; todavía no es una inscripción. Si la persona
        desea otro mes además del actual, registra otra consulta para conservar
        ambos intereses.
      </p>
      <form
        action={action}
        aria-label="Actualizar periodo del interés"
        aria-busy={pending}
        className="space-y-4"
      >
        <input type="hidden" name="interest_id" value={interestId} />
        {state.message && (
          <div
            ref={summary}
            role="alert"
            tabIndex={-1}
            className="notice notice-error"
          >
            {state.message}
          </div>
        )}
        <fieldset
          disabled={pending}
          className="grid min-w-0 gap-4 md:grid-cols-2"
        >
          <legend className="sr-only">Periodo y grupo</legend>
          <div className="space-y-2">
            <label
              htmlFor="interest-period-update"
              className="block text-sm font-medium"
            >
              Mes solicitado
            </label>
            <Input
              id="interest-period-update"
              name="period_month"
              type="month"
              min="2000-01"
              max="2099-12"
              value={month}
              onValueChange={(nextValue) => {
                setMonth(nextValue);
                setEdition("");
              }}
            />
            <p className="text-xs text-muted-foreground">Vacío significa «Sin periodo».</p>
          </div>
          <div className="space-y-2">
            <label
              htmlFor="interest-edition-update"
              className="block text-sm font-medium"
            >
              Edición de ese mes
            </label>
            <Select
              id="interest-edition-update"
              name="edition_id"
              value={edition}
              onValueChange={(nextValue) => setEdition(nextValue)}
            >
              <option value="">Sin edición asignada</option>
              {options.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label ?? "Edición"}, {periodLabel(e.period_month)}
                </option>
              ))}
            </Select>
            <p className="text-xs leading-5 text-muted-foreground">
              Se muestran hasta 100 ediciones del curso; solo se asignan
              grupos activos o en captación del mes elegido.
            </p>
          </div>
          <Button type="submit">
            {pending ? "Guardando…" : "Guardar periodo y edición"}
          </Button>
        </fieldset>
      </form>
    </Card>
  );
}
export function LinkInterestForm({
  interestId,
  courses,
  selectedCourse = "",
}: {
  interestId: string;
  courses: CourseOption[];
  selectedCourse?: string;
}) {
  const [state, action, pending] = useActionState(linkInterestAction, {});
  const [course, setCourse] = useState(selectedCourse);
  const summary = useFormErrors(state);
  return (
    <form
      action={action}
      aria-label="Vincular curso"
      aria-busy={pending}
      className="space-y-4"
    >
      <input type="hidden" name="interest_id" value={interestId} />
      {state.message && (
        <div
          ref={summary}
          role="alert"
          tabIndex={-1}
          className="notice notice-error"
        >
          {state.message}
        </div>
      )}
      <label htmlFor="link-course" className="block text-sm font-medium">
        Curso revisado *
      </label>
      <Select
        id="link-course"
        name="course_id"
        required
        disabled={pending}
        value={course}
        onValueChange={(nextValue) => setCourse(nextValue)}
      >
        <option value="">Selecciona un curso</option>
        {courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
            {c.active ? "" : " (inactivo)"}
          </option>
        ))}
      </Select>
      <Button type="submit" disabled={pending || !course}>
        {pending ? "Vinculando…" : "Vincular curso"}
      </Button>
    </form>
  );
}
