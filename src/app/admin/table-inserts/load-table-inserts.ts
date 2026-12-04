import { getSeatingChart, listSeatingVersions, listTableInsertCrops } from "@/lib/db";
import { canonicalSeatingVersion } from "@/lib/seating";
import { buildTableInserts } from "@/lib/table-inserts";

/** The inserts for the canonical seating chart version (the starred tab in the seating chart). */
export async function loadTableInserts() {
  const version = canonicalSeatingVersion(await listSeatingVersions());
  if (!version) throw new Error("There are no seating chart versions. Run npm run db:migrate.");
  const [chart, crops] = await Promise.all([getSeatingChart(version.id), listTableInsertCrops()]);
  return {
    versionId: version.id,
    versionName: version.name,
    inserts: buildTableInserts(chart.tables, chart.labels, crops),
  };
}
