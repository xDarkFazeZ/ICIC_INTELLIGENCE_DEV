import Link from "next/link";
import { ArrowRight, Plus, ChevronRight, Clock3 } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
import { moduleIcons } from "@/components/admin/module-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { adminHref } from "@/lib/admin/navigation";
import { dashboardDemo as demo } from "../data/demo";

export function DashboardOverview() {
  return (
    <>
      <PageHeading
        title="Resumen de capacitación"
        description={`${demo.period} · Datos de demostración`}
        action={
          <Button asChild>
            <Link href="/admin/planeacion">
              <Plus aria-hidden="true" />
              Nueva programación
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {demo.metrics.map((metric) => {
          const Icon = moduleIcons[metric.slug];
          return (
            <Link
              key={metric.label}
              href={adminHref(metric.slug)}
              className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-info/40"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-[13px] text-muted-foreground">{metric.label}</h2>
                <Icon className="size-4 text-muted-foreground/70" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[32px] leading-tight font-semibold tracking-tight tabular-nums">
                {metric.value}
              </p>
              <p className="mt-3 text-xs leading-5 text-info">{metric.note}</p>
            </Link>
          );
        })}
      </div>
      <div className="grid items-stretch gap-5 xl:grid-cols-2">
        <Card aria-labelledby="demanda-title">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 id="demanda-title" className="text-lg font-semibold">
              Demanda por capacitación
            </h2>
            <Badge>Personas únicas</Badge>
          </div>
          <ul className="space-y-5">
            {demo.demand.map((item) => (
              <li key={item.course}>
                <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                  <span>{item.course}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.people} interesados
                  </span>
                </div>
                <div
                  className="h-2.5 overflow-hidden rounded bg-[#e8edf2]"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded bg-primary"
                    style={{ width: `${(item.people / 33) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              Vista ilustrativa de demanda pendiente
            </p>
            <Link
              href="/admin/demanda"
              className="inline-flex items-center gap-1 text-xs font-medium text-info hover:underline"
            >
              Ver demanda <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Card>
        <Card aria-labelledby="pendientes-title">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="pendientes-title" className="text-lg font-semibold">
              Pendientes de hoy
            </h2>
            <Badge>Ejemplo</Badge>
          </div>
          <ul className="divide-y divide-border">
            {demo.tasks.map((task, index) => (
              <li key={task.slug}>
                <Link
                  href={adminHref(task.slug)}
                  className="group flex items-center gap-3 rounded-md py-3.5 hover:bg-background"
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold tabular-nums ${index === 0 ? "bg-[#fbecef] text-primary" : "bg-background text-muted-foreground"}`}
                  >
                    {task.count}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{task.label}</p>
                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                      {task.detail}
                    </p>
                  </div>
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
          <Button variant="outline" size="sm" asChild className="mt-3">
            <Link href="/admin/seguimiento">
              Ver seguimiento
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </Card>
      </div>
      <Card aria-labelledby="actividad-title">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 id="actividad-title" className="text-lg font-semibold">
            Actividad reciente
          </h2>
          <Clock3 className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <ul className="divide-y divide-border">
          {demo.activity.map((event) => (
            <li key={event.time}>
              <Link
                href={adminHref(event.slug)}
                className="group flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md py-4 hover:bg-background"
              >
                <span className="font-mono text-xs text-muted-foreground">
                  {event.time}
                </span>
                <span className="text-sm font-medium">{event.title}</span>
                <span className="text-sm text-muted-foreground">{event.detail}</span>
                <ChevronRight
                  className="ml-auto size-4 text-muted-foreground group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
