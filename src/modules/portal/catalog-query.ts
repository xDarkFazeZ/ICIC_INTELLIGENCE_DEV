export type CatalogQuery = {
  q: string;
  categoria: string;
  modalidad: string;
  mes: string;
  orden: "fecha" | "nombre";
};

export function readCatalogQuery(
  params: Pick<URLSearchParams, "get">,
): CatalogQuery {
  const month = params.get("mes") ?? "";
  return {
    q: (params.get("q") ?? "").trim().slice(0, 160),
    categoria: (params.get("categoria") ?? "").slice(0, 100),
    modalidad: ["presencial", "virtual", "hibrida"].includes(
      params.get("modalidad") ?? "",
    )
      ? params.get("modalidad")!
      : "",
    mes: /^(20\d{2})-(0[1-9]|1[0-2])$/.test(month) ? month : "",
    orden: params.get("orden") === "nombre" ? "nombre" : "fecha",
  };
}

export function catalogParams(query: CatalogQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value && !(key === "orden" && value === "fecha"))
      params.set(key, value);
  }
  return params;
}

export function catalogHref(query: CatalogQuery) {
  const params = catalogParams(query).toString();
  return "/cursos" + (params ? "?" + params : "");
}

export const emptyCatalogQuery: CatalogQuery = {
  q: "",
  categoria: "",
  modalidad: "",
  mes: "",
  orden: "fecha",
};
