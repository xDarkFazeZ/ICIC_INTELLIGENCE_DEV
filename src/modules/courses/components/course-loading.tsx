export function CourseLoading() {
  return (
    <div role="status" className="space-y-3">
      <p className="text-muted-foreground">Cargando cursos…</p>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} aria-hidden="true" className="h-14 animate-pulse rounded-md bg-muted" />
      ))}
    </div>
  );
}
