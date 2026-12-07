import { ProgramSheet } from "./program-sheet";
import { ProgramTimeline } from "./program-timeline";
import { programMetadata, programViewport, readPhotosLink, readProgram, readUnpluggedNotice } from "./read-program";
import "./program.css";

export const metadata = programMetadata;
export const viewport = programViewport;

export default function ProgramPage() {
  return (
    <ProgramSheet>
      <ProgramTimeline items={readProgram()} notice={readUnpluggedNotice()} photos={readPhotosLink()} />
    </ProgramSheet>
  );
}
