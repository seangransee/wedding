import { readFileSync } from "fs";
import path from "path";
import type { Metadata, Viewport } from "next";
import { readWeddingParty } from "@/app/markdown-content";
import { parseProgram, parseProgramLink, parseProgramNotice, weddingPartyRoles } from "@/lib/program";

const readContent = (fileName: string) => readFileSync(path.join(process.cwd(), "content", fileName), "utf8");

export function readProgram() {
  return parseProgram(readContent("program.md"), {
    // Names only, straight from the site's Wedding Party section (the officiant is listed on her own).
    weddingParty: weddingPartyRoles(readWeddingParty("wedding-party.md").members),
  });
}

/** The unplugged-ceremony pop-up's title and text. */
export function readUnpluggedNotice() {
  return parseProgramNotice(readContent("program-unplugged.md"));
}

/** The shared photo album bar's link and note. */
export function readPhotosLink() {
  return parseProgramLink(readContent("program-photos.md"));
}

// Hidden for now: nothing links to these pages and search engines are asked not to index them.
const programTitle = "Sexi Wedding Program";
const programDescription = "The program for Sean and Lexi's wedding at The Blackstone, December 12, 2026.";

// The link preview image is ./opengraph-image.tsx (src/lib/program-og-image.tsx).
export const programMetadata: Metadata = {
  title: programTitle,
  description: programDescription,
  openGraph: { title: programTitle, description: programDescription, type: "website" },
  robots: { index: false, follow: false },
};

// Always light, whatever the phone's setting (and opt out of browsers' automatic dark modes).
export const programViewport: Viewport = {
  themeColor: "#fbf7ef",
  colorScheme: "only light",
};
