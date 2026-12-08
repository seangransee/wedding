import { programMetadata, programViewport, readPhotosLink, readProgramForVisitor, readUnpluggedNotice } from "../program/read-program";
import { ProgramAdminClient } from "./program-admin-client";
import "../program/program.css";

// /program as a guest would see it at any moment on Dec 12, chosen with the scrubber at the bottom.
export const metadata = { ...programMetadata, title: "Program preview · Sean & Lexi" };
export const viewport = programViewport;

export default async function ProgramAdminPage() {
  return <ProgramAdminClient items={await readProgramForVisitor()} notice={readUnpluggedNotice()} photos={readPhotosLink()} />;
}
