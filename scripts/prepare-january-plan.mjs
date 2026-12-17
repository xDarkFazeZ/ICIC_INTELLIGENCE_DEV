import { readFileSync, writeFileSync } from "node:fs";
// Solo regenera el archivo revisable; no conecta con la base de datos.
const source = JSON.parse(
  readFileSync("data/planning/january-2027.json", "utf8"),
);
if (source.month !== "2027-01-01" || source.courses.length !== 5)
  throw new Error("Revisa el alcance del lote inicial de enero.");
const payload = JSON.stringify(source, null, 2);
if (payload.includes("$plan$"))
  throw new Error("El payload contiene el delimitador reservado.");
const path = "supabase/planning/202701_initial_five_dev.sql";
const sql = readFileSync(path, "utf8");
const pattern = /\$plan\$[\s\S]*?\$plan\$::jsonb/;
if (!pattern.test(sql)) throw new Error("No se encontró el payload del plan.");
writeFileSync(
  path,
  sql.replace(pattern, () => "$plan$" + payload + "$plan$::jsonb"),
);
console.log(
  "Payload de enero sincronizado. Revisa el SQL antes de aplicarlo en DEV.",
);
