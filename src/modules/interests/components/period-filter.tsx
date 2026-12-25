import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { periodLabel } from "@/lib/period";
import { interestListHref, type InterestListQuery } from "../list-query";
export function PeriodFilter({ query }: { query: InterestListQuery }) {
  const scope = { ...query, period: undefined };
  const plain = new URL(interestListHref(scope), "http://127.0.0.1:3000");
  return (
    <details className="filters" key={query.period ?? "all"}>
      <summary>
        <CalendarDays aria-hidden="true" />
        <span className="first-letter:uppercase">
          {query.period === "sin-periodo"
            ? "Sin periodo"
            : query.period
              ? periodLabel(query.period)
              : "Todos los meses"}
        </span>
      </summary>
      <form
        method="get"
        aria-label="Filtrar solicitudes por periodo"
        className="filter-fields"
      >
        {Array.from(plain.searchParams).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <div>
          <label htmlFor="demand-month">Mes solicitado</label>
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
        <Button type="submit">Ver mes</Button>
        {query.period && (
          <Button asChild variant="ghost">
            <Link href={interestListHref(scope)}>Todos los meses</Link>
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link href={interestListHref({ ...scope, period: "sin-periodo" })}>
            Sin periodo
          </Link>
        </Button>
      </form>
    </details>
  );
}
