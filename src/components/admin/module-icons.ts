import {
  House,
  UsersRound,
  UserPlus,
  ContactRound,
  ChartNoAxesCombined,
  CalendarRange,
  CalendarDays,
  GraduationCap,
  TicketCheck,
  Wallet,
  UserCheck,
  MessagesSquare,
  ChartPie,
} from "lucide-react";
import type { AdminSlug } from "@/lib/admin/navigation";

export const moduleIcons = {
  dashboard: House,
  clientes: UsersRound,
  solicitudes: UserPlus,
  seguimiento: ContactRound,
  demanda: ChartNoAxesCombined,
  planeacion: CalendarRange,
  calendario: CalendarDays,
  cursos: GraduationCap,
  ediciones: CalendarRange,
  inscripciones: TicketCheck,
  pagos: Wallet,
  asistencia: UserCheck,
  comunicaciones: MessagesSquare,
  reportes: ChartPie,
} satisfies Record<AdminSlug, typeof House>;
