export type Edition = {
  archived_at?: string | null;
  portal_interest_enabled?: boolean;
  visibility?: string;
  id: string;
  course_id: string;
  plan_id: string | null;
  label: string | null;
  period_month: string | null;
  origin: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  modality: string | null;
  location: string | null;
  syllabus: string | null;
  min_participants: number;
  capacity: number | null;
  activity_type: "curso" | "charla";
  facilitator_name: string | null;
  facilitator_role: "instructor" | "ponentes";
  facilitator_status: "pendiente" | "propuesto" | "confirmado";
  location_confirmed: boolean;
  syllabus_delivery: "pendiente" | "incluido" | "individual";
  notes: string | null;
  revision: number;
  created_at: string;
};
export type EditionPayload = {
  course_id: string;
  label: string;
  period_month: string;
  origin: string;
  status: string;
  start_date: string;
  end_date: string;
  modality: string;
  location: string;
  syllabus: string;
  min_participants: number;
  capacity: number | null;
  activity_type?: "curso" | "charla";
  facilitator_name?: string;
  facilitator_role?: "instructor" | "ponentes";
  facilitator_status?: "pendiente" | "propuesto" | "confirmado";
  location_confirmed?: boolean;
  syllabus_delivery?: "pendiente" | "incluido" | "individual";
  prices?: PriceInput[];
  sessions?: SessionInput[];
  notes: string;
  public_base: string;
  public_tax: string;
};
export type EditionPrice = {
  id: string;
  edition_id: string;
  price_type: string;
  base_amount: number;
  tax_amount: number;
  currency: string;
  tax_mode: "fixed" | "invoice_optional";
  invoice_tax_rate: number;
};
export type PriceInput = {
  price_type: "afiliado" | "publico" | "estudiante";
  base_amount: string;
  tax_amount: string;
  tax_mode: "fixed" | "invoice_optional";
  invoice_tax_rate: string;
};
export type SessionInput = {
  id: string;
  starts_local: string;
  ends_local: string;
};
export type EditionSession = {
  id: string;
  edition_id: string;
  room_id: string | null;
  starts_at: string;
  ends_at: string;
};
export type EditionItem = Edition & {
  course_title: string;
  course_active: boolean | null;
  public_base: string;
  public_tax: string;
  linked_interests: number;
  preinscribed: number;
  confirmed: number;
  prices: EditionPrice[];
  sessions: EditionSession[];
};
export type EditionFormState = {
  message?: string;
  fieldErrors?: Record<string, string>;
};
export const editionStatuses: Record<string, string> = {
  borrador: "Recaudando alumnos",
  aprobada: "Activo",
  publicada: "Publicada",
  en_curso: "En curso",
  finalizada: "Finalizada",
  cancelada: "Cancelado",
  reprogramada: "Reprogramada",
};
