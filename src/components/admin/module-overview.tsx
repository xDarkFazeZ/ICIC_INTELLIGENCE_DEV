import Link from "next/link";
import { ArrowRight, Layers3, CircleDashed } from "lucide-react";
import {
  adminHref,
  getAdminModule,
  type AdminSlug,
} from "@/lib/admin/navigation";
import { PageHeading } from "@/components/ui/page-heading";
import { moduleIcons } from "./module-icons";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function ModuleOverview({ slug }: { slug: AdminSlug }) {
  const item = getAdminModule(slug)!;
  const Icon = moduleIcons[slug];
  return (
    <>
      <PageHeading
        title={item.title}
        description={item.description}
        action={
          <Badge className="border border-border bg-card">
            <CircleDashed className="size-3.5" aria-hidden="true" />
            Módulo en preparación
          </Badge>
        }
      />
      <Card className="max-w-3xl">
        <Icon className="mb-4 size-5 text-muted" aria-hidden="true" />
        <h2 className="text-lg font-semibold">
          Este módulo está en preparación
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
          La captura y consulta de este módulo todavía no están disponibles.
          Puedes continuar trabajando en cursos, ediciones, solicitudes y
          calendario.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link href="/admin/dashboard">
            Volver al dashboard
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </Card>
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Card aria-labelledby="alcance-title">
          <div className="mb-3 flex items-center gap-2">
            <Layers3 className="size-4 text-info" aria-hidden="true" />
            <h2 id="alcance-title" className="font-semibold">
              Alcance del módulo
            </h2>
          </div>
          <p className="text-sm leading-7 text-muted">{item.scope}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {item.features.map((feature) => (
              <li key={feature}>
                <Badge>{feature}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card aria-labelledby="relacionados-title">
          <h2 id="relacionados-title" className="mb-3 font-semibold">
            Continuar en el panel
          </h2>
          <ul className="divide-y divide-border">
            {item.related.map((related) => {
              const target = getAdminModule(related)!;
              const RelatedIcon = moduleIcons[target.slug];
              return (
                <li key={related}>
                  <Link
                    href={adminHref(related)}
                    className="flex min-h-12 items-center gap-3 py-3 text-sm hover:text-info"
                  >
                    <RelatedIcon
                      className="size-4 text-muted"
                      aria-hidden="true"
                    />
                    <span className="flex-1">{target.title}</span>
                    <ArrowRight
                      className="size-4 text-muted"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </>
  );
}
