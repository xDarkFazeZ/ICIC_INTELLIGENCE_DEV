import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { periodLabel } from "@/lib/period";
import { interestListHref, type InterestListQuery } from "../list-query";
export function PeriodFilter({ query }: { query: InterestListQuery }) {
  const scope = { ...query, period: undefined };
  const plain = new URL(interestListHref(scope), "http://127.0.0.1:3000");
  return (
    <Card className="period-filter space-y-3">
      <form
        key={query.period ?? "all"}
        method="get"
        className="flex flex-wrap items-end gap-3"
        aria-label="Filtrar solicitudes por periodo"
      >
        {Array.from(plain.searchParams).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <div className="space-y-2">
          <label htmlFor="demand-month" className="block text-sm font-medium">
            Mes solicitado
          </label>
          <Input
            id="demand-month"
            name="periodo"
            type="month"
            min="2000-01"
            max="2099-12"
            defaultValue={
              query.period && query.period !== "sin-periodo" ? query.period : ""
            }
          />
        </div>
        <Button type="submit" variant="outline">
          Ver periodo
        </Button>
        <Button asChild variant="ghost">
          <Link href={interestListHref(scope)}>Todos los periodos</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href={interestListHref({ ...scope, period: "sin-periodo" })}>
            Sin periodo
          </Link>
        </Button>
      </form>
      <p role="status" className="text-xs leading-5 text-muted">
        Mostrando:{" "}
        {query.period === "sin-periodo"
          ? "Sin periodo"
          : query.period
            ? periodLabel(query.period)
            : "Todos los periodos"}
        . El mes solicitado se conserva separado de la fecha de captura. Los
        datos sin mes no se asignan automáticamente.
      </p>
    </Card>
  );
}
