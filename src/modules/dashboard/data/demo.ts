// Fixtures de presentación; no representan resultados reales de Supabase.
export const dashboardDemo = {
  period: "Enero 2027",
  metrics: [
    {
      label: "Interesados únicos",
      value: 128,
      note: "+18% vs. diciembre",
      slug: "demanda",
    },
    {
      label: "Cursos publicados",
      value: 10,
      note: "5 institucionales / 5 por demanda",
      slug: "planeacion",
    },
    {
      label: "Inscritos confirmados",
      value: 76,
      note: "Con cobertura y cupo validados",
      slug: "inscripciones",
    },
    {
      label: "Pagos por revisar",
      value: 12,
      note: "Acción pendiente",
      slug: "pagos",
    },
  ],
  demand: [
    { course: "AutoCAD", people: 28 },
    { course: "CivilCAD", people: 23 },
    { course: "Excel costos", people: 19 },
    { course: "Revit", people: 16 },
    { course: "Neodata", people: 14 },
  ],
  tasks: [
    {
      count: 12,
      label: "pagos por validar",
      detail: "Revisar cobertura y comprobantes",
      slug: "pagos",
    },
    {
      count: 8,
      label: "nuevos registros de interés",
      detail: "Dar seguimiento a las solicitudes",
      slug: "seguimiento",
    },
    {
      count: 3,
      label: "cursos sin mínimo confirmado",
      detail: "Revisar la viabilidad de las ediciones",
      slug: "planeacion",
    },
    {
      count: 2,
      label: "solicitudes empresariales",
      detail: "Consultar las necesidades de capacitación",
      slug: "solicitudes",
    },
  ],
  activity: [
    {
      time: "09:15",
      title: "Nueva preinscripción",
      detail: "AutoCAD · Ana Martínez",
      slug: "inscripciones",
    },
    {
      time: "08:50",
      title: "Comprobante recibido",
      detail: "CivilCAD · Luis Pérez",
      slug: "pagos",
    },
    {
      time: "08:30",
      title: "Solicitud empresarial",
      detail: "15 lugares · Revit",
      slug: "solicitudes",
    },
  ],
} as const;
