export function CourseLoading() {
  return (
    <div
      role="status"
      aria-label="Cargando catálogo de cursos"
      className="space-y-5"
    >
      <p className="text-sm text-muted">Cargando cursos de Supabase DEV…</p>
      <div
        aria-hidden="true"
        className="h-20 animate-pulse rounded-xl border border-border bg-white"
      />
      <div
        aria-hidden="true"
        className="h-72 animate-pulse rounded-xl border border-border bg-white"
      />
    </div>
  );
}
