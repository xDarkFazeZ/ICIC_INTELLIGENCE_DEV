export type Person = {
  archived_at?: string | null;
  id: string;
  full_name: string;
  email: string | null;
  phone_e164: string | null;
  profession: string | null;
  employment: string | null;
  created_at: string;
};
export type Interest = {
  archived_at?: string | null;
  period_month: string | null;
  edition_id: string | null;
  id: string;
  person_id: string;
  company_id: string | null;
  course_id: string | null;
  requested_topic: string | null;
  type: string;
  requested_seats: number;
  preferred_schedule: string | null;
  preferred_level: string | null;
  requested_hours: number | null;
  preferred_location: string | null;
  required_documents: string | null;
  status: string;
  source: string;
  created_at: string;
};
export type InterestEvent = {
  id: string;
  interest_id: string;
  staff_id: string | null;
  event_type: string;
  channel: string | null;
  notes: string | null;
  occurred_at: string;
};
export type CourseOption = { id: string; title: string; active: boolean };
export type InterestItem = Interest & {
  person: Person;
  course: CourseOption | null;
};
export type CapturePayload = {
  period_month: string;
  person_id: string;
  full_name: string;
  email: string;
  phone_e164: string;
  profession: string;
  employment: string;
  allow_shared_contact: boolean;
  course_id: string;
  requested_topic: string;
  preferred_schedule: string;
  preferred_level: string;
  source: string;
  notes: string;
};
export type CaptureResult = { interest_id: string; reused: boolean; order_id?: string };
export type InterestFormState = {
  message?: string;
  fieldErrors?: Record<string, string>;
  matches?: Person[];
};
export const openInterestStatuses = [
  "registrado",
  "espera_oferta",
  "oferta_enviada",
  "inscripcion_pendiente",
] as const;
export const interestStatusLabels: Record<string, string> = {
  registrado: "Registrado",
  espera_oferta: "En espera de oferta",
  oferta_enviada: "Oferta enviada",
  inscripcion_pendiente: "Preinscripción",
  confirmado: "Confirmado",
  cerrado_sin_concretar: "Cerrado sin concretar",
};
