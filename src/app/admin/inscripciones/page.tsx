import { Suspense } from "react";
import Link from "next/link";
import { PageHeading } from "@/components/ui/page-heading";
import { Flash } from "@/components/admin/flash";
import { Button } from "@/components/ui/button";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { Directory } from "@/modules/registrations/directory";
import type { Summary } from "@/modules/registrations/types";

export const metadata = { title: "Inscripciones" };

export default function Page(props: PageProps<"/admin/inscripciones">) {
  return <Suspense fallback={<p role="status">Cargando inscripciones…</p>}><DirectoryContent {...props} /></Suspense>;
}

async function DirectoryContent({ searchParams }: PageProps<"/admin/inscripciones">) {
  const query = await searchParams;
  const db = await getPrototypeDatabase();
  const rows: Summary[] = [];
  for (let offset=0; ; offset+=500) {
    const { data,error } = await db.from("icic_directory")
      .select("id,order_id,folio,status,quoted_total,period_month,full_name,cmic_affiliated,course,edition,paid,grouped,price_type")
      .order("created_at",{ascending:false}).order("id").range(offset,offset+499);
    if (error) return <p role="alert">No se pudo cargar el directorio de inscripciones. Vuelve a intentarlo.</p>;
    rows.push(...data);
    if (data.length<500) break;
  }
  return (
    <>
      <PageHeading title="Inscripciones"
        action={<Button asChild><Link href="/admin/inscripciones/nueva">Nueva preinscripción</Link></Button>} />
      {query.estado==="error" && <p role="alert" className="notice notice-error">No se pudo guardar. Revisa la edición y la tarifa.</p>}
      {query.estado==="sin_costo" && <Flash message="Alumno registrado sin costo" />}
      {query.estado==="registrada" && <Flash message="Preinscripción creada" />}
      {query.estado==="guardada" && <Flash message="Cambios guardados" />}
      <Directory rows={rows} initialQuery={typeof query.q==="string"?query.q:""} initialStatus={typeof query.filtro==="string"?query.filtro:""} />
    </>
  );
}
