import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { InterestLoading, NewInterestContent } from "@/modules/interests/components/views";

export const metadata = { title: "Nueva preinscripción" };

async function Options({ searchParams }: PageProps<"/admin/inscripciones/nueva">) {
  const db = await getPrototypeDatabase();
  const [courses, editions, prices] = await Promise.all([
    db.from("courses").select("id,title").is("archived_at", null),
    db.from("course_editions").select("id,label,course_id,period_month")
      .is("archived_at", null).not("period_month", "is", null)
      .in("status", ["borrador","aprobada","publicada","en_curso"]).order("period_month"),
    db.from("edition_prices").select("*").in("price_type", ["publico","afiliado","estudiante"]),
  ]);
  if (courses.error || editions.error || prices.error)
    return <p role="alert">No se pudieron consultar las ediciones y sus tarifas.</p>;
  const options = editions.data.flatMap(e => {
    const course = courses.data.find(c => c.id === e.course_id);
    const rates = prices.data.filter(p => p.edition_id === e.id);
    if (!course || !rates.length || !e.period_month) return [];
    const month = e.period_month.slice(0,7);
    return [{
      id: e.id, course_id: e.course_id, month, prices: rates,
      label: [course.title, e.label, month].filter(Boolean).join(" · "),
    }];
  });
  if (!options.length) return <p>Agrega una edición con periodo y tarifa individual para continuar.</p>;
  return <NewInterestContent searchParams={searchParams} registrationEditions={options} />;
}

export default function Page(props: PageProps<"/admin/inscripciones/nueva">) {
  return (
    <>
      <PageHeading title="Nueva preinscripción"
        description="Elige el grupo, la tarifa y si requiere factura. El pago quedará pendiente y el lugar seguirá sin confirmar." />
      <Suspense fallback={<InterestLoading />}><Options {...props} /></Suspense>
    </>
  );
}
