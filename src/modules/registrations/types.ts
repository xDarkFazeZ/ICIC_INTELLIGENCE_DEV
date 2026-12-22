export type DirectoryRow = {
  id: string;
  person_id: string;
  interest_id: string | null;
  order_id: string | null;
  edition_id: string | null;
  folio: string | null;
  status: "interesada" | "preinscrita" | "confirmada";
  quoted_total: number | null;
  requires_invoice: boolean | null;
  edition_price_id: string | null;
  period_month: string | null;
  course_id: string | null;
  requested_topic: string | null;
  created_at: string;
  revision: string;
  person_revision: string;
  full_name: string;
  email: string | null;
  phone_e164: string | null;
  profession: string | null;
  employment: string | null;
  cmic_affiliated: boolean | null;
  course: string;
  edition: string | null;
  price_type: string | null;
  paid: number | null;
  grouped: boolean;
  can_quote: boolean;
};

export const statuses = {
  confirmada: "Inscrito",
  preinscrita: "Preinscrito",
  interesada: "Interesado",
};

export type Summary = Pick<DirectoryRow, "id" | "order_id" | "folio" | "status" | "quoted_total" |
  "period_month" | "full_name" | "cmic_affiliated" | "course" | "edition" | "paid" | "grouped" | "price_type">;
