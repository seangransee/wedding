import { ProgramSheet } from "./program-sheet";
import { ProgramTimeline } from "./program-timeline";
import { programMetadata, programViewport, readPhotosLink, readProgramForVisitor, readUnpluggedNotice } from "./read-program";
import "./program.css";

export const metadata = programMetadata;
export const viewport = programViewport;

export default async function ProgramPage() {
  return (
    <ProgramSheet>
      <ProgramTimeline items={await readProgramForVisitor()} notice={readUnpluggedNotice()} photos={readPhotosLink()} />
    </ProgramSheet>
  );
}
