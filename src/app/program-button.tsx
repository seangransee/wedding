"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  PROGRAM_LINK_FROM_MINUTES,
  PROGRAM_LINK_UNTIL_MINUTES,
  programLinkDue,
  programMinutes,
  programMomentAt,
} from "@/lib/program";
import { hasVisitedProgram } from "@/lib/program-visit";

const PROGRAM_LINK_START = programMomentAt(PROGRAM_LINK_FROM_MINUTES).getTime();
const PROGRAM_LINK_END = programMomentAt(PROGRAM_LINK_UNTIL_MINUTES).getTime();
// setTimeout misfires past ~24.8 days; further out, the visibility check below catches it.
const MAX_TIMEOUT = 2 ** 31 - 1;

/**
 * A "View the program" card at the top of the sticky nav from 4:30 pm until midnight on the wedding day, styled like
 * the program itself, and always in a browser that has opened /program as a guest (`hasVisitedProgram`). Checked on
 * the client so cached pages show and hide it on time; it renders nothing on the server and outside that window.
 */
export function ProgramButton() {
  const [visible, setVisible] = useState(false);
  const [tonight, setTonight] = useState(true);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      const now = Date.now();
      setVisible(programLinkDue(now) || hasVisitedProgram());
      // "Tonight" on the wedding day (and that night); a visitor who opened the program early sees the date.
      setTonight(programMinutes(new Date(now)) !== null);
      const next = now < PROGRAM_LINK_START ? PROGRAM_LINK_START : now < PROGRAM_LINK_END ? PROGRAM_LINK_END : null;
      if (next !== null && next - now < MAX_TIMEOUT) {
        timer = setTimeout(check, next - now);
      }
    };
    check();
    // Phones throttle timers while asleep, so recheck when the page comes back.
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  if (!visible) return null;

  return (
    <Link href="/program" className="guest-program-button">
      <span aria-hidden="true" className="guest-program-button-sketch" />
      <span className="guest-program-button-text">
        <span className="guest-program-button-eyebrow">{tonight ? "Tonight" : "December 12"}</span>
        <span className="guest-program-button-label">View the program</span>
      </span>
      <span aria-hidden="true" className="guest-program-button-arrow">
        →
      </span>
    </Link>
  );
}
