import type { Metadata } from "next";
import { Suspense } from "react";
import {
  LiveDashboard,
  DashboardLoading,
} from "@/modules/dashboard/components/live-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage({
  searchParams,
}: PageProps<"/admin/dashboard">) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <LiveDashboard searchParams={searchParams} />
    </Suspense>
  );
}
