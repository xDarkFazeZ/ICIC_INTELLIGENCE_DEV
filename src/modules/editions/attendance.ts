/** Por qué todavía no se puede generar la lista, o null si ya se puede. */
export function attendanceBlock(edition: { confirmed: number; min_participants: number; status: string; sessions: unknown[] }) {
  if (["cancelada", "reprogramada"].includes(edition.status)) return "El grupo está cancelado o reprogramado.";
  if (!edition.confirmed || edition.confirmed < edition.min_participants)
    return "La lista de asistencia estará disponible con " + Math.max(1, edition.min_participants)
      + (edition.min_participants > 1 ? " inscritos." : " inscrito.");
  if (!edition.sessions.length) return "Agrega las sesiones del grupo para generar la lista de asistencia.";
  return null;
}
