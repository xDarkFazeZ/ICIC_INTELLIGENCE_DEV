"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { getCourseService } from "./context";
import { CourseError } from "../errors";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import type { CourseFormState } from "../types";
import { courseIdSchema } from "../schemas/course";
import { revalidateCourseViews } from "./revalidate-views";

function readForm(form: FormData) {
  const active = form.get("active");
  return {
    title: form.get("title"),
    slug: form.get("slug"),
    category: form.get("category"),
    level: form.get("level"),
    description: form.get("description"),
    syllabus: form.get("syllabus"),
    active: active === "true" ? true : active === "false" ? false : undefined,
  };
}
function actionError(error: unknown): CourseFormState {
  unstable_rethrow(error);
  if (error instanceof CourseError)
    return {
      status: "error",
      message: error.message,
      fieldErrors: error.fieldErrors,
    };
  if (error instanceof PrototypeAccessError)
    return { status: "error", message: error.message };
  return {
    status: "error",
    message:
      "No se pudo comprobar el guardado. Revisa el listado antes de volver a intentarlo.",
  };
}
export async function createCourseAction(
  _previous: CourseFormState,
  form: FormData,
): Promise<CourseFormState> {
  const returnInterest = form.get("interest_return");
  if (returnInterest && !courseIdSchema.safeParse(returnInterest).success)
    return {
      status: "error",
      message:
        "La solicitud de retorno no es válida. Abre de nuevo el formulario.",
    };
  let course;
  try {
    const service = await getCourseService(true, form);
    course = await service.create(readForm(form));
  } catch (error) {
    return actionError(error);
  }
  revalidateCourseViews();
  if (typeof returnInterest === "string" && returnInterest) {
    redirect(
      "/admin/solicitudes/" +
        returnInterest +
        "?" +
        new URLSearchParams({
          resultado: "curso_creado",
          curso: course.title.slice(0, 80),
          seleccionar: course.id,
        }),
    );
  }
  redirect("/admin/cursos?resultado=creado");
}
export async function updateCourseAction(
  id: string,
  revision: string,
  _previous: CourseFormState,
  form: FormData,
): Promise<CourseFormState> {
  try {
    const service = await getCourseService(true, form);
    await service.update(id, revision, readForm(form));
  } catch (error) {
    return actionError(error);
  }
  revalidateCourseViews();
  redirect("/admin/cursos?resultado=actualizado");
}
