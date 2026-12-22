export type AdminModule = {
  slug: string;
  title: string;
  group: "Inicio" | "Gestión de capacitación" | "Operación";
  description: string;
  scope: string;
  features: readonly [string, string, string];
  related: readonly string[];
};

export const adminModules = [
  {
    slug: "dashboard",
    title: "Inicio",
    group: "Inicio",
    description: "Una vista general de la operación de capacitación.",
    scope: "Resumen mensual de planeación, demanda y solicitudes del sistema.",
    features: ["Indicadores", "Pendientes", "Actividad"],
    related: ["demanda", "planeacion"],
  },
  {
    slug: "clientes",
    title: "Clientes",
    group: "Gestión de capacitación",
    description: "Personas, empresas y contactos en un solo lugar.",
    scope:
      "El expediente distinguirá personas, empresas afiliadas y no afiliadas, sin fusionar automáticamente contactos que compartan teléfono o correo.",
    features: [
      "Directorio de personas",
      "Empresas y afiliación",
      "Historial de capacitación",
    ],
    related: ["solicitudes", "inscripciones"],
  },
  {
    slug: "solicitudes",
    title: "Solicitudes",
    group: "Gestión de capacitación",
    description: "El punto de entrada de las necesidades de capacitación.",
    scope:
      "Se registrará el canal de origen y se separarán los lugares en cursos abiertos de las solicitudes de capacitación empresarial cerrada.",
    features: [
      "Registro multicanal",
      "Solicitudes individuales",
      "Solicitudes empresariales",
    ],
    related: ["clientes", "seguimiento", "demanda"],
  },
  {
    slug: "seguimiento",
    title: "Seguimiento",
    group: "Gestión de capacitación",
    description: "Cada interés, con su siguiente paso e historial.",
    scope:
      "Los contactos y cambios de estado conservarán su historial. Un interés sin respuesta no se eliminará ni se contará de nuevo por cada consulta.",
    features: [
      "Bandeja de prospectos",
      "Ofertas y respuestas",
      "Historial de contactos",
    ],
    related: ["solicitudes", "demanda", "comunicaciones"],
  },
  {
    slug: "demanda",
    title: "Oferta y demanda",
    group: "Gestión de capacitación",
    description: "Necesidades reales para orientar la oferta de cursos.",
    scope:
      "Se contarán personas únicas por curso y periodo, con grupos excluyentes de interesados, preinscritos y confirmados. La demanda atendida se separará de la pendiente.",
    features: [
      "Ranking por curso",
      "Demanda sin atender",
      "Preferencias de capacitación",
    ],
    related: ["solicitudes", "planeacion", "cursos"],
  },
  {
    slug: "planeacion",
    title: "Planeación mensual",
    group: "Gestión de capacitación",
    description: "De la demanda a una oferta mensual viable.",
    scope:
      "La meta inicial será de cinco cursos institucionales y cinco por demanda. La selección, aprobación y publicación requerirán revisión humana.",
    features: [
      "Plan mensual configurable",
      "Viabilidad de ediciones",
      "Aprobación y publicación",
    ],
    related: ["demanda", "cursos", "calendario"],
  },
  {
    slug: "calendario",
    title: "Calendario",
    group: "Gestión de capacitación",
    description: "Ediciones y sesiones para coordinar la operación.",
    scope:
      "La programación mostrará horarios de Aguascalientes y verificará disponibilidad de instructores y aulas antes de publicar una edición.",
    features: [
      "Agenda de sesiones",
      "Instructores y espacios",
      "Disponibilidad de recursos",
    ],
    related: ["planeacion", "cursos", "asistencia"],
  },
  {
    slug: "cursos",
    title: "Cursos y ediciones",
    group: "Gestión de capacitación",
    description: "La base permanente de la oferta de capacitación.",
    scope:
      "Un curso conservará su identidad en el catálogo. Las fechas, instructor, cupos y precios pertenecerán a cada edición programada.",
    features: [
      "Catálogo permanente",
      "Temarios y categorías",
      "Ediciones por curso",
    ],
    related: ["planeacion", "calendario", "demanda"],
  },
  {
    slug: "ediciones",
    title: "Ediciones de cursos",
    group: "Gestión de capacitación",
    description: "Grupos y condiciones del mismo curso por periodo.",
    scope:
      "Planeación y registro histórico de ediciones, con demanda por mes solicitado.",
    features: [
      "Grupos por curso",
      "Periodos y cupos",
      "Historial de ediciones",
    ],
    related: ["cursos", "solicitudes", "planeacion"],
  },
  {
    slug: "inscripciones",
    title: "Inscripciones",
    group: "Operación",
    description: "Preinscripciones, órdenes y participantes por edición.",
    scope:
      "La preinscripción no confirma un lugar. La confirmación requerirá cobertura validada, requisitos y cupo disponible en una operación transaccional.",
    features: [
      "Bandeja de preinscripciones",
      "Órdenes individuales y grupales",
      "Lista de espera",
    ],
    related: ["pagos", "asistencia", "clientes"],
  },
  {
    slug: "pagos",
    title: "Pagos",
    group: "Operación",
    description: "Revisión de pagos y cobertura por orden.",
    scope:
      "Los pagos se contabilizarán una sola vez por orden. FECAP se distinguirá del ingreso de efectivo y los comprobantes se conservarán de forma privada en Drive.",
    features: [
      "Pagos por validar",
      "Comprobantes y revisiones",
      "Cobertura FECAP",
    ],
    related: ["inscripciones", "reportes"],
  },
  {
    slug: "asistencia",
    title: "Participantes y asistencia",
    group: "Operación",
    description: "Confirmación previa y asistencia efectiva, por separado.",
    scope:
      "La respuesta de asistencia será independiente de la presencia por sesión. Una negativa no cancelará automáticamente la inscripción ni generará una devolución.",
    features: [
      "Participantes confirmados",
      "Respuesta previa de asistencia",
      "Asistencia por sesión",
    ],
    related: ["inscripciones", "calendario", "comunicaciones"],
  },
  {
    slug: "comunicaciones",
    title: "Comunicaciones",
    group: "Operación",
    description: "Seguimiento de avisos y mensajes de capacitación.",
    scope:
      "El correo se integrará con Resend. WhatsApp preparará mensajes para envío manual; abrir una conversación no acreditará envío, entrega ni lectura.",
    features: ["Cola de correo", "WhatsApp asistido", "Historial y reintentos"],
    related: ["seguimiento", "inscripciones", "asistencia"],
  },
  {
    slug: "reportes",
    title: "Reportes",
    group: "Operación",
    description: "Indicadores para revisar resultados y tomar decisiones.",
    scope:
      "Los reportes se consultarán en la aplicación, con PostgreSQL como fuente oficial. Se separarán ingresos de efectivo, cobertura autorizada, ocupación y demanda.",
    features: [
      "Demanda y conversión",
      "Ingresos y cobertura",
      "Ocupación y asistencia",
    ],
    related: ["dashboard", "pagos", "demanda"],
  },
] as const satisfies readonly AdminModule[];

export type AdminSlug = (typeof adminModules)[number]["slug"];
export const navigationGroups = [
  "Inicio",
  "Gestión de capacitación",
  "Operación",
] as const;

export function getAdminModule(slug: string) {
  return adminModules.find((item) => item.slug === slug);
}

export function adminHref(slug: string) {
  return `/admin/${slug}`;
}

// This is availability of implemented workflows, never an authorization rule.
export const operationalModules = new Set<string>([
  "inscripciones",
  "pagos",
  "dashboard",
  "cursos",
  "ediciones",
  "solicitudes",
  "calendario",
]);
