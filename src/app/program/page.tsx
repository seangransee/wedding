import { ProgramSheet } from "./program-sheet";
import { ProgramTimeline } from "./program-timeline";
import { programMetadata, programViewport, readProgram } from "./read-program";
import "./program.css";

export const metadata = programMetadata;
export const viewport = programViewport;

export default function ProgramPage() {
  return (
    <ProgramSheet>
      <ProgramTimeline items={readProgram()} />
    </ProgramSheet>
  );
}
