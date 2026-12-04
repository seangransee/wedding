import { getSeatingChart, listSeatingVersions, listTableInsertCrops } from "@/lib/db";
import { buildTableInserts } from "@/lib/table-inserts";

/** The inserts for one seating chart version: the requested one, or the newest tab when there's none. */
export async function loadTableInserts(requestedVersionId: string | null) {
  const versions = await listSeatingVersions();
  const version = versions.find((row) => row.id === requestedVersionId) ?? versions.at(-1);
  if (!version) throw new Error("There are no seating chart versions. Run npm run db:migrate.");
  const [chart, crops] = await Promise.all([getSeatingChart(version.id), listTableInsertCrops()]);
  return {
    versionId: version.id,
    versions: versions.map(({ id, name }) => ({ id, name })),
    inserts: buildTableInserts(chart.tables, chart.labels, crops),
  };
}
