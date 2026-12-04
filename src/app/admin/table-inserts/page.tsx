import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, ADMIN_PASSWORD } from "@/lib/cookies";
import { isUuid } from "@/lib/seating";
import { AdminLoginForm } from "../admin-client";
import { loadTableInserts } from "./load-table-inserts";
import { TableInsertsClient } from "./table-inserts-client";
import "./table-inserts.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Table numbers - Sexi Wedding",
  robots: { index: false, follow: false },
};

export default async function TableInsertsPage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string | string[] }>;
}) {
  const isAdmin = (await cookies()).get(ADMIN_COOKIE_NAME)?.value === ADMIN_PASSWORD;

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-[#fde8f1] px-6 py-12 text-[#4a1027]">
        <section className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-xl flex-col items-center justify-center text-center">
          <p
            className="text-4xl text-[#be185d] sm:text-5xl"
            style={{ fontFamily: "var(--font-brand-script)", fontWeight: 400 }}
          >
            Sean + Lexi
          </p>
          <h1 className="mt-5 text-4xl font-semibold text-[#8f2448] sm:text-5xl">Table numbers</h1>
          <p className="mt-4 max-w-md text-base text-[#4a1027]/75">
            Enter the admin password to see the table number cards.
          </p>
          <div className="mt-8 w-full rounded-lg border border-[#df7fa3] bg-[#fff8fb]/85 p-6 shadow-[0_30px_80px_-50px_rgba(143,36,72,0.9)]">
            <AdminLoginForm />
          </div>
        </section>
      </main>
    );
  }

  const { v } = await searchParams;
  const data = await loadTableInserts(typeof v === "string" && isUuid(v) ? v : null);
  return <TableInsertsClient key={data.versionId} {...data} />;
}
