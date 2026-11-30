import { programMetadata } from "../program/read-program";
import { ResetAndRedirect } from "./reset-and-redirect";

// Forgets this browser's "I acknowledge" on the unplugged notice, then opens /program so it pops up again.
export const metadata = programMetadata;

export default function ProgramNoticePage() {
  return <ResetAndRedirect />;
}
