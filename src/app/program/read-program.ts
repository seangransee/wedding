import { readFileSync } from "fs";
import path from "path";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { readWeddingParty } from "@/app/markdown-content";
import { GUEST_COOKIE_NAME } from "@/lib/cookies";
import { getGuestPageData } from "@/lib/db";
import {
  parseProgram,
  parseProgramLink,
  parseProgramNotice,
  personalizeProgram,
  weddingPartyRoles,
  type ProgramMealSelection,
} from "@/lib/program";
import { isValidSlug } from "@/lib/slug";

const readContent = (fileName: string) => readFileSync(path.join(process.cwd(), "content", fileName), "utf8");

export function readProgram() {
  return parseProgram(readContent("program.md"), {
    // Names only, straight from the site's Wedding Party section (the officiant is listed on her own).
    weddingParty: weddingPartyRoles(readWeddingParty("wedding-party.md").members),
  });
}

/**
 * The program as this visitor should see it: a guest whose invitation link set the guest cookie and who RSVP'd yes
 * sees their party's own entrées and dietary notes in place of the full entrée list. Everyone else (and anyone,
 * if the database can't be reached) sees the full menu.
 */
export async function readProgramForVisitor() {
  const items = readProgram();
  return personalizeProgram(items, await readGuestMealSelections());
}

async function readGuestMealSelections(): Promise<ProgramMealSelection[]> {
  const slug = (await cookies()).get(GUEST_COOKIE_NAME)?.value;
  if (!isValidSlug(slug)) return [];
  try {
    const data = await getGuestPageData(slug);
    if (!data?.rsvp || data.rsvp.status !== "yes") return [];
    const attending = data.rsvp.attendingCount ?? 0;
    return data.attendees
      .filter((attendee) => attendee.position <= attending)
      .map((attendee) => ({
        // An unnamed place card falls back to the invitation's name (alone) or "Guest 2".
        name: attendee.fullName.trim() || (attending === 1 ? data.guest.name : `Guest ${attendee.position}`),
        meal: attendee.mealType,
        dietaryNotes: attendee.dietaryNotes,
      }));
  } catch (error) {
    console.error("Program: couldn't load the guest's meal choices", error);
    return [];
  }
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
