import type { CourseInput } from "./types";

export class CourseError extends Error {
  constructor(
    public readonly code:
      "validation" | "duplicate_slug" | "not_found" | "conflict" | "database",
    message: string,
    public readonly fieldErrors?: Partial<Record<keyof CourseInput, string>>,
  ) {
    super(message);
    this.name = "CourseError";
  }
}
