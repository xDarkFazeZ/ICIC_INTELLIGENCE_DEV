import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CalendarContent,
  CalendarLoading,
} from "@/modules/calendar/components/calendar-content";

export const metadata: Metadata = { title: "Calendario" };

export default function Page({ searchParams }: PageProps<"/admin/calendario">) {
  return (
    <Suspense fallback={<CalendarLoading />}>
      <CalendarContent searchParams={searchParams} administrative />
    </Suspense>
  );
}
