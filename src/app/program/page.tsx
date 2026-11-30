import { ProgramSheet } from "./program-sheet";
import { ProgramTimeline } from "./program-timeline";
import { programMetadata, programViewport, readProgram, readUnpluggedNotice } from "./read-program";
import "./program.css";

export const metadata = programMetadata;
export const viewport = programViewport;

export default function ProgramPage() {
  return (
    <ProgramSheet>
      <ProgramTimeline items={readProgram()} notice={readUnpluggedNotice()} />
    </ProgramSheet>
  );
}
