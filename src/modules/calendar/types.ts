export type CalendarSession = {
  id: string;
  edition_id: string;
  course_id: string;
  title: string;
  edition_label: string | null;
  starts_at: string;
  ends_at: string;
  status: string;
  location: string | null;
  location_confirmed: boolean;
  facilitator_name: string | null;
  facilitator_status: string;
  href: string;
};
/** month: mes en que el portal ofrece el curso. */
export type CalendarCourse = { id: string; title: string; month?: string };
