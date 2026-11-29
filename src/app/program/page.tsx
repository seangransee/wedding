import type { Metadata, Viewport } from "next";
import { EB_Garamond } from "next/font/google";
import { readFileSync } from "fs";
import path from "path";
import { parseProgram } from "@/lib/program";
import { ProgramTimeline } from "./program-timeline";
import "./program.css";

// Hidden for now: nothing links here and search engines are asked not to index it.
export const metadata: Metadata = {
  title: "Program · Sean & Lexi",
  description: "The program for Sean and Lexi's wedding at The Blackstone, December 12, 2026.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1f17" },
  ],
};

const bodySerif = EB_Garamond({
  variable: "--font-program-body",
  weight: ["400", "500"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export default function ProgramPage() {
  const items = parseProgram(readFileSync(path.join(process.cwd(), "content", "program.md"), "utf8"));

  return (
    <main className={`program-page ${bodySerif.variable}`}>
      <div className="program-sheet">
        <header className="program-header">
          <p className="program-eyebrow">The wedding of</p>
          <h1 className="program-names">
            Sean <span className="program-ampersand">&amp;</span> Lexi
          </h1>
          <p className="program-date">Saturday, December 12, 2026</p>
          <p className="program-venue">The Blackstone · Chicago</p>
        </header>

        <div className="program-sketch" role="img" aria-label="Ink sketch of The Blackstone Hotel" />

        <section className="program-section" aria-labelledby="program-evening">
          <h2 className="program-heading" id="program-evening">
            Order of the Evening
          </h2>
          <ProgramTimeline items={items} />
        </section>

        <footer className="program-footer">
          <span className="program-glyph" aria-hidden="true">
            囍
          </span>
          <p className="program-brand">Sean + Lexi = Sexi</p>
        </footer>
      </div>
    </main>
  );
}
