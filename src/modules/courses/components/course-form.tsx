"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CourseImageField, type InitialImage } from "./course-image-field";
import { Save, LoaderCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormSection } from "@/components/ui/form-section";
import { Card } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { suggestCourseSlug } from "../schemas/course";
import type {
  CourseFormAction,
  CourseFormValues,
  CourseFormState,
} from "../types";

const blankValues: CourseFormValues = {
  title: "",
  slug: "",
  category: "",
  level: "",
  description: "",
  syllabus: "",
  active: "true",
};
const initialState: CourseFormState = { status: "idle" };
const fields = [
  {
    name: "title",
    label: "Nombre del curso",
    required: true,
    maxLength: 160,
    help: "Usa el nombre del curso. Sus fechas y grupos se administran en ediciones.",
  },
  {
    name: "slug",
    label: "Identificador del curso",
    required: true,
    maxLength: 180,
    help: "Debe ser único: letras sin acentos, números y guiones. Se propone a partir del nombre.",
  },
  {
    name: "category",
    label: "Categoría",
    required: false,
    maxLength: 80,
    help: "Por ejemplo: Software, Administración o Seguridad.",
  },
  {
    name: "level",
    label: "Nivel",
    required: false,
    maxLength: 60,
    help: "Por ejemplo: Básico, Intermedio o Avanzado.",
  },
  {
    name: "description",
    label: "Descripción",
    required: false,
    maxLength: 3000,
    help: "Explica el objetivo y a quién está dirigido.",
  },
  {
    name: "syllabus",
    label: "Temario",
    required: false,
    maxLength: 12000,
    help: "Escribe un tema por línea. Puedes completarlo después.",
  },
] as const;

export function CourseForm({
  initialImage,
  action,
  initialValues,
  mode,
  returnInterestId,
}: {
  action: CourseFormAction;
  initialImage?: InitialImage;
  initialValues?: CourseFormValues;
  mode: "create" | "edit";
  returnInterestId?: string;
}) {
  const [values, setValues] = useState<CourseFormValues>(
    initialValues ?? blankValues,
  );
  const [customSlug, setCustomSlug] = useState(mode === "edit");
  const image = useRef<Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: CourseFormState, data: FormData) => {
      if (image.current) data.set("image", image.current, "cover.webp");
      return action(prev, data);
    },
    initialState,
  );
  const errorSummary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== "error") return;
    const first = Object.keys(state.fieldErrors ?? {})[0];
    if (first) document.getElementById("course-" + first)?.focus();
    else errorSummary.current?.focus();
  }, [state]);
  function change(name: (typeof fields)[number]["name"], value: string) {
    if (name === "slug") setCustomSlug(true);
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === "title" && !customSlug
        ? { slug: suggestCourseSlug(value) }
        : {}),
    }));
  }
  function renderField(field: (typeof fields)[number]) {
    const error = state.fieldErrors?.[field.name],
      id = "course-" + field.name;
    const props = {
      id,
      name: field.name,
      required: field.required,
      maxLength: field.maxLength,
      value: values[field.name],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => change(field.name, event.target.value),
      "aria-invalid": !!error,
      "aria-describedby": id + "-help" + (error ? " " + id + "-error" : ""),
    };
    const wide = ["title", "slug", "description", "syllabus"].includes(
      field.name,
    );
    return (
      <div key={field.name} className={"form-field" + (wide ? " is-wide" : "")}>
        <label htmlFor={id}>
          {field.label}
          {field.required && <span aria-hidden="true"> *</span>}
        </label>
        {field.name === "description" || field.name === "syllabus" ? (
          <Textarea {...props} rows={field.name === "syllabus" ? 5 : 3} />
        ) : (
          <Input {...props} autoComplete="off" />
        )}
        <p id={id + "-help"} className="field-help">
          {field.help}
        </p>
        {error && (
          <p id={id + "-error"} className="field-error">
            {error}
          </p>
        )}
      </div>
    );
  }
  return (
    <Card className="record-surface">
      <div className="record-heading">
        <h2>Ficha del curso</h2>
        <p>
          Información permanente del catálogo. Las fechas, grupos y tarifas se
          administran en Ediciones.
        </p>
      </div>
      <form
        action={formAction}
        onSubmit={(event) => {
          if (processing) event.preventDefault();
        }}
        noValidate
        aria-label={mode === "create" ? "Alta de curso" : "Edición de curso"}
        aria-busy={pending}
        className="record-form"
      >
        {returnInterestId && (
          <input
            type="hidden"
            name="interest_return"
            value={returnInterestId}
          />
        )}
        {state.status === "error" && (
          <div
            ref={errorSummary}
            role="alert"
            tabIndex={-1}
            className="notice notice-error mb-6"
          >
            {state.message}
          </div>
        )}
        <fieldset disabled={pending} className="min-w-0">
          <legend className="sr-only">Información del catálogo</legend>
          <FormSection
            title="Información general"
            description="Los campos con * son obligatorios."
          >
            {fields
              .filter((f) =>
                ["title", "slug", "category", "level"].includes(f.name),
              )
              .map(renderField)}
          </FormSection>
          <FormSection title="Contenido del curso">
            {fields
              .filter((f) => ["description", "syllabus"].includes(f.name))
              .map(renderField)}
          </FormSection>
          <CourseImageField
            initial={initialImage}
            fileRef={image}
            busy={setProcessing}
          />
          <FormSection title="Disponibilidad">
            <div className="form-field is-wide">
              <label htmlFor="course-active">Estado del catálogo</label>
              <Select
                id="course-active"
                name="active"
                value={values.active}
                onChange={(event) =>
                  setValues((v) => ({
                    ...v,
                    active: event.target.value as "true" | "false",
                  }))
                }
                aria-invalid={!!state.fieldErrors?.active}
                aria-describedby={
                  "course-active-help" +
                  (state.fieldErrors?.active ? " course-active-error" : "")
                }
              >
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </Select>
              <p id="course-active-help" className="field-help">
                Inactivo retira la oferta del curso del portal y conserva sus
                ediciones e historial. Este cambio no habilita el borrado
                definitivo. Activo no publica una edición ni abre inscripciones.
              </p>
              {state.fieldErrors?.active && (
                <p id="course-active-error" className="field-error">
                  {state.fieldErrors.active}
                </p>
              )}
            </div>
          </FormSection>
        </fieldset>
        <div className="form-actions">
          <Button type="submit" disabled={pending || processing}>
            {pending ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {pending
              ? "Guardando…"
              : mode === "create"
                ? "Crear curso"
                : "Guardar cambios"}
          </Button>
          <Button variant="ghost" asChild>
            <Link
              href={
                returnInterestId
                  ? "/admin/solicitudes/" + returnInterestId
                  : "/admin/cursos"
              }
            >
              <ArrowLeft aria-hidden="true" />
              {returnInterestId ? "Volver a la solicitud" : "Cancelar"}
            </Link>
          </Button>
        </div>
      </form>
    </Card>
  );
}
