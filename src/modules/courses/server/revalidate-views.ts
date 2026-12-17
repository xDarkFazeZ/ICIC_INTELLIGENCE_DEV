import "server-only";
import { revalidatePath } from "next/cache";

// El catálogo se utiliza también en revisión de borrado, ediciones y selectores.
// Invalidar el layout existente incluye sus páginas dinámicas y prefetched views.
export function revalidateCourseViews() {
  revalidatePath("/admin", "layout");
  for (const path of ["/", "/cursos", "/calendario", "/solicitudes"])
    revalidatePath(path);
  revalidatePath("/cursos/[slug]", "page");
}
