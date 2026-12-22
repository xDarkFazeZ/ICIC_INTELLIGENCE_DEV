import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { periodLabel } from "@/lib/period";
import { interestListHref, type InterestListQuery } from "../list-query";
export function PeriodFilter({ query }: { query: InterestListQuery }) {
  const scope = { ...query, period: undefined };
  const plain = new URL(interestListHref(scope), "http://127.0.0.1:3000");
  return (
    <div className="collection-toolbar">
      <form
        key={query.period ?? "all"}
        method="get"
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
        {query.period && (
          <Button asChild variant="ghost">
            <Link href={interestListHref(scope)}>Todos los periodos</Link>
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link href={interestListHref({ ...scope, period: "sin-periodo" })}>
            Sin periodo
          </Link>
        </Button>
      </form>
      <p role="status" className="mt-2 text-[13px] text-muted-foreground">
        Por mes solicitado:{" "}
        {query.period === "sin-periodo"
          ? "Sin periodo"
          : query.period
            ? periodLabel(query.period)
            : "Todos los periodos"}
      </p>
    </div>
  );
}
