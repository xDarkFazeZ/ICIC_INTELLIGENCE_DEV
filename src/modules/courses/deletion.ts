import { z } from "zod";

const count = z.number().int().nonnegative();
export const courseDeletionReviewSchema = z.object({
  course: z.object({
    id: z.uuid(),
    title: z.string(),
    slug: z.string(),
    created_at: z.string(),
    active: z.boolean(),
  }),
  revision: z.string().regex(/^[a-f0-9]{32}$/),
  relations: z.object({
    editions: count,
    sessions: count,
    prices: count,
    interests: count,
    offers: count,
    orders: count,
    enrollments: count,
    payments: count,
    portal_requests: count,
    history: count,
  }),
  can_delete: z.boolean(),
});
export type CourseDeletionReview = z.infer<typeof courseDeletionReviewSchema>;
export const deletionRelationLabels: Record<
  keyof CourseDeletionReview["relations"],
  string
> = {
  editions: "Ediciones",
  sessions: "Sesiones",
  prices: "Tarifas",
  interests: "Solicitudes de interés",
  offers: "Ofertas enviadas",
  orders: "Órdenes de registro",
  enrollments: "Inscripciones",
  payments: "Pagos",
  portal_requests: "Solicitudes del portal",
  history: "Registros de auditoría",
};
export class CourseDeletionError extends Error {
  constructor(
    public readonly code:
      | "not_found"
      | "conflict"
      | "blocked"
      | "confirmation"
      | "database",
    message: string,
  ) {
    super(message);
    this.name = "CourseDeletionError";
  }
}
export interface CourseDeletionRepository {
  review(id: string): Promise<CourseDeletionReview>;
  remove(id: string, revision: string, confirmation: string): Promise<string>;
}
export type CourseDeletionState = { message?: string };
const command = z
  .object({
    id: z.uuid(),
    revision: z.string().regex(/^[a-f0-9]{32}$/),
    confirmation: z.literal("ELIMINAR"),
    acknowledged: z.literal(true),
  })
  .strict();
export class CourseDeletionService {
  constructor(private readonly repository: CourseDeletionRepository) {}
  review(id: string) {
    if (!z.uuid().safeParse(id).success)
      throw new CourseDeletionError(
        "not_found",
        "El identificador del curso no es válido.",
      );
    return this.repository.review(id);
  }
  remove(raw: unknown) {
    const result = command.safeParse(raw);
    if (!result.success)
      throw new CourseDeletionError(
        "confirmation",
        "Escribe ELIMINAR y confirma que entiendes que el borrado es permanente. Si recargaste el curso, vuelve a revisar sus datos.",
      );
    const { id, revision, confirmation } = result.data;
    return this.repository.remove(id, revision, confirmation);
  }
}
