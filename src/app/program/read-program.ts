import { readFileSync } from "fs";
import path from "path";
import type { Metadata, Viewport } from "next";
import { parseProgram } from "@/lib/program";

export function readProgram() {
  return parseProgram(readFileSync(path.join(process.cwd(), "content", "program.md"), "utf8"));
}

// Hidden for now: nothing links to these pages and search engines are asked not to index them.
export const programMetadata: Metadata = {
  title: "Program · Sean & Lexi",
  description: "The program for Sean and Lexi's wedding at The Blackstone, December 12, 2026.",
  robots: { index: false, follow: false },
};

// Always light, whatever the phone's setting (and opt out of browsers' automatic dark modes).
export const programViewport: Viewport = {
  themeColor: "#fbf7ef",
  colorScheme: "only light",
};
