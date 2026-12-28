import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeading } from "@/components/ui/page-heading";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { Editor } from "@/modules/registrations/editor";
import { ArrowLeft } from "lucide-react";
import { Estado } from "@/components/icic/estado";

export const metadata = { title: "Ficha del alumno" };

export default function Page(props: PageProps<"/admin/inscripciones/[id]">) {
  return <Suspense fallback={<p role="status">Cargando ficha…</p>}><Detail {...props} /></Suspense>;
}

async function Detail({ params,searchParams }: PageProps<"/admin/inscripciones/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const query = await searchParams;
  const filters = new URLSearchParams();
  for (const key of ["q","filtro"]) {
    const value = query[key];
    if (typeof value==="string" && value) filters.set(key,value.slice(0,100));
  }
  const suffix = filters.size ? "?"+filters : "";
  const db = await getPrototypeDatabase();
  const { data: row,error } = await db.from("icic_directory").select("*").eq("id",id).maybeSingle();
  if (error) return <p role="alert">No se pudo consultar la ficha del alumno.</p>;
  if (!row) notFound();
  const prices = row.can_quote && row.edition_id ? await db.from("edition_prices").select("*")
    .eq("edition_id",row.edition_id).in("price_type",["afiliado","publico","estudiante"]) : {data:[],error:null};
  if (prices.error) return <p role="alert">No se pudieron consultar las tarifas.</p>;
  // Datos complementarios: si fallan, la ficha se muestra igual.
  const [company, accepted] = await Promise.all([
    row.order_id
      ? db.from("registration_orders").select("billing_name").eq("id",row.order_id).maybeSingle().then(r => r.data?.billing_name)
      : null,
    row.interest_id
      ? db.from("portal_interest_requests").select("contact_accepted_at").eq("interest_id",row.interest_id)
        .not("contact_accepted_at","is",null).order("contact_accepted_at",{ascending:false}).limit(1).maybeSingle()
        .then(r => r.data?.contact_accepted_at)
      : null,
  ]);
  return (
    <>
      <Link className="back-link" href={"/admin/inscripciones"+suffix}><ArrowLeft aria-hidden="true" />Inscripciones</Link>
      <PageHeading title={row.full_name} action={<Estado dominio="inscripcion" valor={row.status} />} />
      <Editor key={row.id} row={row} company={company} acceptedAt={accepted} prices={prices.data} suffix={suffix} />
    </>
  );
}
