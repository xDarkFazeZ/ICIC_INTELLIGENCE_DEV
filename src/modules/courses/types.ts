export type CourseRecord = {
  image_path?: string | null;
  image_alt?: string | null;
  archived_at?: string | null;
  id: string;
  title: string;
  slug: string;
  category: string | null;
  level: string | null;
  description: string | null;
  syllabus: string | null;
  active: boolean;
  created_at: string;
};
export type CourseWrite = Omit<
  CourseRecord,
  "id" | "created_at" | "archived_at"
>;
export type CourseInput = {
  title: string;
  slug: string;
  category: string;
  level: string;
  description: string;
  syllabus: string;
  active: boolean;
};
export type CourseListQuery = {
  period?: string;
  q: string;
  status: "all" | "active" | "inactive";
  page: number;
  pageSize: number;
};
export type CourseList = {
  records: CourseRecord[];
  total: number;
  page: number;
  pageSize: number;
};
export interface CourseRepository {
  list(query: CourseListQuery): Promise<CourseList>;
  findById(id: string): Promise<CourseRecord | null>;
  create(input: CourseWrite): Promise<CourseRecord>;
  update(
    id: string,
    input: CourseWrite,
    expected: CourseRecord,
  ): Promise<CourseRecord | null>;
}
export type CourseFormValues = Omit<CourseInput, "active"> & {
  active: "true" | "false";
};
export type CourseFormState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Partial<Record<keyof CourseInput, string>>;
};
export type CourseFormAction = (
  previous: CourseFormState,
  data: FormData,
) => Promise<CourseFormState>;
