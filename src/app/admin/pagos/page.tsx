import { Suspense } from "react";
import type { Metadata } from "next";
import { Billing } from "@/modules/billing";

export const metadata: Metadata = { title: "Pagos" };

export default function Page({searchParams}: PageProps<"/admin/pagos">) {
  return <Suspense fallback={<p role="status">Cargando pagos…</p>}><Billing searchParams={searchParams} /></Suspense>;
}
