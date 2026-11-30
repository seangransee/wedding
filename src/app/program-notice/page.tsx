import type { Metadata } from "next";
import { ResetAndRedirect } from "./reset-and-redirect";

// Forgets this browser's "I acknowledge" on the unplugged notice, then opens /program so it pops up again.
export const metadata: Metadata = {
  title: "Program · Sean & Lexi",
  robots: { index: false, follow: false },
};

export default function ProgramNoticePage() {
  return <ResetAndRedirect />;
}
