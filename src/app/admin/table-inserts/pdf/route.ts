import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, ADMIN_PASSWORD } from "@/lib/cookies";
import { makeTableInsertPdf } from "@/lib/table-insert-pdf";
import { loadTableInserts } from "../load-table-inserts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /admin/table-inserts/pdf?format=5x7|letter&v=<seating version id>
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if ((await cookies()).get(ADMIN_COOKIE_NAME)?.value !== ADMIN_PASSWORD) {
    return new Response("Admin login required.", { status: 401, headers });
  }
  const params = new URL(request.url).searchParams;
  const format = params.get("format");
  if (format !== "5x7" && format !== "letter") {
    return new Response("Choose 5x7 or letter.", { status: 400, headers });
  }
  try {
    const { inserts } = await loadTableInserts(params.get("v"));
    const pdf = await makeTableInsertPdf(inserts, format);
    return new Response(new Uint8Array(pdf), { headers: {
      ...headers,
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="sexi-wedding-table-numbers-${format === "letter" ? "8.5x11" : "5x7"}.pdf"`,
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    console.error("Table insert PDF failed", error);
    return new Response("Export failed. Please try again.", { status: 500, headers });
  }
}
