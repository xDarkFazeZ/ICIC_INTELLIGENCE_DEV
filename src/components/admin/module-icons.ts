import {
  LayoutDashboard,
  UsersRound,
  Inbox,
  ContactRound,
  ChartNoAxesCombined,
  CalendarRange,
  CalendarDays,
  BookOpen,
  ClipboardList,
  Wallet,
  UserCheck,
  MessagesSquare,
  ChartPie,
} from "lucide-react";
import type { AdminSlug } from "@/lib/admin/navigation";

export const moduleIcons = {
  dashboard: LayoutDashboard,
  clientes: UsersRound,
  solicitudes: Inbox,
  seguimiento: ContactRound,
  demanda: ChartNoAxesCombined,
  planeacion: CalendarRange,
  calendario: CalendarDays,
  cursos: BookOpen,
  ediciones: CalendarRange,
  inscripciones: ClipboardList,
  pagos: Wallet,
  asistencia: UserCheck,
  comunicaciones: MessagesSquare,
  reportes: ChartPie,
} satisfies Record<AdminSlug, typeof LayoutDashboard>;
