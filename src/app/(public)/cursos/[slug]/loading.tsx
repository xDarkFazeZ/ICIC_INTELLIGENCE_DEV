export default function CourseDetailLoading() {
  return (
    <div
      className="space-y-7"
      role="status"
      aria-label="Cargando detalle del curso"
    >
      <p className="text-sm text-muted-foreground">Capacitaciones / Detalle del curso</p>
      <div className="grid gap-7 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <p className="text-lg font-medium">
            Cargando información de capacitación…
          </p>
          <div
            aria-hidden="true"
            className="h-10 w-3/4 animate-pulse rounded-lg bg-border"
          />
          <div
            aria-hidden="true"
            className="h-96 animate-pulse rounded-xl border border-border bg-white"
          />
        </div>
        <div
          aria-hidden="true"
          className="h-96 animate-pulse rounded-xl border border-border bg-white"
        />
      </div>
    </div>
  );
}
