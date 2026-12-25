export default function CourseDetailLoading() {
  return (
    <div className="edition-layout" role="status" aria-label="Cargando detalle del curso">
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground">Cargando información del curso…</p>
        <div aria-hidden="true" className="h-10 w-3/4 animate-pulse rounded-lg bg-muted" />
        <div aria-hidden="true" className="h-80 animate-pulse rounded-xl bg-muted" />
      </div>
      <div aria-hidden="true" className="h-96 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
