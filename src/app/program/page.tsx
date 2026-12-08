import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, ADMIN_PASSWORD } from "@/lib/cookies";
import { ProgramSheet } from "./program-sheet";
import { RememberProgramVisit } from "./remember-program-visit";
import { ProgramTimeline } from "./program-timeline";
import { programMetadata, programViewport, readPhotosLink, readProgramForVisitor, readUnpluggedNotice } from "./read-program";
import "./program.css";

export const metadata = programMetadata;
export const viewport = programViewport;

export default async function ProgramPage() {
  // Admins checking the program shouldn't turn on the nav's program card in their own browser.
  const isAdmin = (await cookies()).get(ADMIN_COOKIE_NAME)?.value === ADMIN_PASSWORD;
  return (
    <ProgramSheet>
      {isAdmin ? null : <RememberProgramVisit />}
      <ProgramTimeline items={await readProgramForVisitor()} notice={readUnpluggedNotice()} photos={readPhotosLink()} />
    </ProgramSheet>
  );
}
