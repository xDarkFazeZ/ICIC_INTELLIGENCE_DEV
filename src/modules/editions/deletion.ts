import { z } from "zod";

const count = z.number().int().nonnegative();

export const editionDeletionReviewSchema = z.object({
  edition: z.object({
    id: z.uuid(),
    course_id: z.uuid(),
    course_title: z.string(),
    label: z.string().nullable(),
    status: z.string(),
    period_month: z.string().nullable(),
    start_date: z.string().nullable(),
    end_date: z.string().nullable(),
  }),
  revision: z.string().regex(/^[a-f0-9]{32}$/),
  children: z.object({
    sessions: count,
    prices: count,
  }),
  relations: z.object({
    previous_editions: count,
    interests: count,
    offers: count,
    orders: count,
    enrollments: count,
    payments: count,
    portal_requests: count,
    attendance: count,
    history: count,
  }),
  can_delete: z.boolean(),
});

export type EditionDeletionReview = z.infer<
  typeof editionDeletionReviewSchema
>;
export type EditionDeletionState = { message?: string };

export const editionDeletionRelationLabels: Record<
  keyof EditionDeletionReview["relations"],
  string
> = {
  previous_editions: "Ediciones que la referencian",
  interests: "Solicitudes de interés vinculadas",
  offers: "Ofertas enviadas",
  orders: "Órdenes de registro",
  enrollments: "Inscripciones",
  payments: "Pagos",
  portal_requests: "Solicitudes del portal",
  attendance: "Registros de asistencia",
  history: "Registros de auditoría",
};

export class EditionDeletionError extends Error {
  constructor(
    public readonly code:
      | "not_found"
      | "conflict"
      | "blocked"
      | "status"
      | "confirmation"
      | "database",
    message: string,
  ) {
    super(message);
    this.name = "EditionDeletionError";
  }
}

export interface EditionDeletionRepository {
  review(id: string): Promise<EditionDeletionReview>;
  remove(id: string, revision: string, confirmation: string): Promise<string>;
}

const command = z
  .object({
    id: z.uuid(),
    revision: z.string().regex(/^[a-f0-9]{32}$/),
    confirmation: z.literal("ELIMINAR"),
    acknowledged: z.literal(true),
  })
  .strict();

export class EditionDeletionService {
  constructor(private readonly repository: EditionDeletionRepository) {}

  review(id: string) {
    if (!z.uuid().safeParse(id).success)
      throw new EditionDeletionError(
        "not_found",
        "El identificador de la edición no es válido.",
      );
    return this.repository.review(id);
  }

  remove(raw: unknown) {
    const result = command.safeParse(raw);
    if (!result.success)
      throw new EditionDeletionError(
        "confirmation",
        "Escribe ELIMINAR y confirma que entiendes que se quitarán la edición, sus sesiones y tarifas.",
      );
    const { id, revision, confirmation } = result.data;
    return this.repository.remove(id, revision, confirmation);
  }
}
