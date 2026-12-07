import { programMetadata, programViewport, readPhotosLink, readProgram, readUnpluggedNotice } from "../program/read-program";
import { ProgramAdminClient } from "./program-admin-client";
import "../program/program.css";

// /program as a guest would see it at any moment on Dec 12, chosen with the scrubber at the bottom.
export const metadata = { ...programMetadata, title: "Program preview · Sean & Lexi" };
export const viewport = programViewport;

export default function ProgramAdminPage() {
  return <ProgramAdminClient items={readProgram()} notice={readUnpluggedNotice()} photos={readPhotosLink()} />;
}
