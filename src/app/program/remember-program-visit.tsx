"use client";

import { useEffect } from "react";
import { rememberProgramVisit } from "@/lib/program-visit";

/** Opening /program (as a guest, not an admin) keeps the "View the program" card in this browser's nav from now on. */
export function RememberProgramVisit() {
  useEffect(() => {
    rememberProgramVisit();
  }, []);
  return null;
}
