// Datos ficticios del portal. Curso y edición son entidades independientes.
export type PublicCourse = {
  slug: string;
  title: string;
  category: "Software" | "Administración";
  level: string;
  summary: string;
  syllabus: readonly string[];
};
export type PublicEdition = {
  id: string;
  courseSlug: string;
  status: "publicada";
  visibility: "publica";
  startsAt: string;
  endsAt: string;
  schedule: string;
  hours: number;
  modality: "Presencial" | "Virtual";
  location: string;
  capacity: number;
  confirmed: number;
  prices: readonly { label: string; total: number }[];
};
export const publicCourses: readonly PublicCourse[] = [
  {
    slug: "autocad-basico",
    title: "AutoCAD básico",
    category: "Software",
    level: "Básico",
    summary: "Domina las herramientas esenciales de dibujo técnico.",
    syllabus: [
      "Interfaz y comandos esenciales",
      "Capas y dibujo técnico",
      "Acotaciones y presentación de planos",
    ],
  },
  {
    slug: "civilcad",
    title: "CivilCAD",
    category: "Software",
    level: "Intermedio",
    summary:
      "Aplica herramientas de topografía al desarrollo de tus proyectos.",
    syllabus: [
      "Configuración del entorno y puntos",
      "Superficies y curvas de nivel",
      "Perfiles y secciones de terreno",
    ],
  },
  {
    slug: "excel-costos",
    title: "Excel aplicado a costos",
    category: "Software",
    level: "Intermedio",
    summary: "Organiza y analiza los costos de tus proyectos de construcción.",
    syllabus: [
      "Estructura de presupuestos",
      "Fórmulas y análisis de costos",
      "Presentación de resultados",
    ],
  },
  {
    slug: "revit",
    title: "Revit",
    category: "Software",
    level: "Básico",
    summary:
      "Da tus primeros pasos en el modelado de información para la construcción.",
    syllabus: [
      "Introducción al entorno BIM",
      "Elementos y modelado arquitectónico",
      "Documentación de proyectos",
    ],
  },
  {
    slug: "neodata",
    title: "Neodata",
    category: "Software",
    level: "Básico",
    summary: "Conoce las bases para integrar presupuestos y precios unitarios.",
    syllabus: [
      "Catálogos e insumos",
      "Análisis de precios unitarios",
      "Integración del presupuesto",
    ],
  },
  {
    slug: "finanzas",
    title: "Finanzas para no financieros",
    category: "Administración",
    level: "Básico",
    summary:
      "Comprende la información financiera para tomar mejores decisiones.",
    syllabus: [
      "Lectura de estados financieros",
      "Flujo de efectivo",
      "Indicadores para la toma de decisiones",
    ],
  },
];
export const publicEditions: readonly PublicEdition[] = [
  {
    id: "autocad-enero-2027",
    courseSlug: "autocad-basico",
    status: "publicada",
    visibility: "publica",
    startsAt: "2027-01-11T09:00:00-06:00",
    endsAt: "2027-01-15T13:00:00-06:00",
    schedule: "09:00–13:00",
    hours: 20,
    modality: "Presencial",
    location: "ICIC Aguascalientes · sede de demostración",
    capacity: 20,
    confirmed: 12,
    prices: [
      { label: "Afiliado", total: 1700 },
      { label: "Público general", total: 2200 },
    ],
  },
  {
    id: "civilcad-enero-2027",
    courseSlug: "civilcad",
    status: "publicada",
    visibility: "publica",
    startsAt: "2027-01-18T09:00:00-06:00",
    endsAt: "2027-01-22T13:00:00-06:00",
    schedule: "09:00–13:00",
    hours: 20,
    modality: "Presencial",
    location: "ICIC Aguascalientes · sede de demostración",
    capacity: 20,
    confirmed: 8,
    prices: [
      { label: "Afiliado", total: 1700 },
      { label: "Público general", total: 2200 },
    ],
  },
  {
    id: "excel-enero-2027",
    courseSlug: "excel-costos",
    status: "publicada",
    visibility: "publica",
    startsAt: "2027-01-18T16:00:00-06:00",
    endsAt: "2027-01-22T20:00:00-06:00",
    schedule: "16:00–20:00",
    hours: 20,
    modality: "Virtual",
    location: "Aula virtual de demostración",
    capacity: 25,
    confirmed: 10,
    prices: [
      { label: "Afiliado", total: 1700 },
      { label: "Público general", total: 2200 },
    ],
  },
  {
    id: "finanzas-enero-2027",
    courseSlug: "finanzas",
    status: "publicada",
    visibility: "publica",
    startsAt: "2027-01-25T16:00:00-06:00",
    endsAt: "2027-01-27T20:00:00-06:00",
    schedule: "16:00–20:00",
    hours: 12,
    modality: "Presencial",
    location: "ICIC Aguascalientes · sede de demostración",
    capacity: 20,
    confirmed: 6,
    prices: [
      { label: "Afiliado", total: 1500 },
      { label: "Público general", total: 1900 },
    ],
  },
];
export function findPublicCourse(slug: string) {
  return publicCourses.find((course) => course.slug === slug);
}
export function findPublicEdition(slug: string) {
  return publicEditions.find(
    (edition) =>
      edition.courseSlug === slug &&
      edition.status === "publicada" &&
      edition.visibility === "publica",
  );
}
export function formatEditionDates(edition: PublicEdition) {
  const formatter = new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Mexico_City",
  });
  return formatter.formatRange(
    new Date(edition.startsAt),
    new Date(edition.endsAt),
  );
}
export function formatMXN(total: number) {
  return (
    new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
      maximumFractionDigits: 0,
    }).format(total) + " MXN"
  );
}
