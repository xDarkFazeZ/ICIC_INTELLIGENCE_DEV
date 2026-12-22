import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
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
    <div className="space-y-5">
      <PageHeading title="Inscripciones" description="Selecciona el nombre para consultar o editar la ficha del alumno."
        action={<div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/admin/solicitudes/nueva">Registrar interés</Link></Button>
          <Button asChild><Link href="/admin/inscripciones/nueva"><Plus aria-hidden="true" />Nueva preinscripción</Link></Button>
        </div>} />
      {query.estado==="error" && <p role="alert">No se pudo guardar. Revisa la edición y la tarifa.</p>}
      {query.estado==="registrada" && <p role="status">Preinscripción creada.</p>}
      {query.estado==="guardada" && <p role="status">Cambios guardados.</p>}
      <Directory rows={rows} initialQuery={typeof query.q==="string"?query.q:""} initialStatus={typeof query.filtro==="string"?query.filtro:""} />
    </div>
  );
}
