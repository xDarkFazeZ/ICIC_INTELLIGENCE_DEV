import type { EditionPrice, EditionSession } from "../editions/types";
export type PublicOffering = {
  image_path?: string | null;
  image_alt?: string | null;
  id: string;
  course_id: string;
  slug: string;
  title: string;
  category: string | null;
  description: string | null;
  label: string | null;
  period_month: string;
  activity_type: string;
  modality: string | null;
  location: string | null;
  location_confirmed: boolean;
  facilitator_name: string | null;
  facilitator_status: string;
  facilitator_role: string;
  min_participants: number;
  capacity: number | null;
  syllabus_delivery: string;
  prices: EditionPrice[];
  sessions: EditionSession[];
};
export type PortalPayload = {
  full_name: string;
  email: string;
  phone_e164: string;
  notes: string;
};
export type PortalReceipt = {
  request_id: string;
  edition_id: string;
  payload: PortalPayload;
  state: "review" | "registered" | "archived";
  interest_id: string | null;
  created_at: string;
  resolved_at: string | null;
};
export type PortalFormState = {
  accepted?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};
