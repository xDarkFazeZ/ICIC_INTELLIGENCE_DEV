import { Suspense } from "react";
import {
  CalendarContent,
  CalendarLoading,
} from "@/modules/calendar/components/calendar-content";
export default function Page({ searchParams }: PageProps<"/calendario">) {
  return (
    <Suspense fallback={<CalendarLoading />}>
      <CalendarContent searchParams={searchParams} />
    </Suspense>
  );
}
