import { generateProgramOgImage } from "@/lib/program-og-image";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Sean Gransee & Lexi Lorimer's wedding program, with an ink sketch of The Blackstone";

export default function handler() {
  return generateProgramOgImage();
}
