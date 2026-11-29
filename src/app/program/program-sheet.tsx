import type { ReactNode } from "react";
import { programSerif } from "@/fonts";

/** The program page around its timeline: shared by /program and /program-admin. */
export function ProgramSheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <main className={`program-page ${programSerif.variable} ${className}`.trim()}>
      <div className="program-sheet">
        <header className="program-header">
          <p className="program-eyebrow">The wedding of</p>
          <h1 className="program-names">
            <span className="program-name">Sean Gransee</span>
            <span className="program-ampersand" aria-label="and">
              &amp;
            </span>
            <span className="program-name">Lexi Lorimer</span>
          </h1>
          <p className="program-date">Saturday, December 12, 2026</p>
          <p className="program-venue">The Blackstone · Chicago</p>
        </header>

        <div className="program-sketch" role="img" aria-label="Ink sketch of The Blackstone Hotel" />

        <section className="program-section" aria-labelledby="program-evening">
          <h2 className="program-heading" id="program-evening">
            Order of the Evening
          </h2>
          {children}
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
