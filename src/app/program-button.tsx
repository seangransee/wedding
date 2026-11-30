"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { programMomentAt } from "@/lib/program";

/** 5:00 pm in Chicago on the wedding day: the button appears then and stays. */
const PROGRAM_BUTTON_START = programMomentAt(17 * 60).getTime();
// setTimeout misfires past ~24.8 days; further out, the visibility check below catches it.
const MAX_TIMEOUT = 2 ** 31 - 1;

/**
 * A "View the program" button at the top of the sticky nav from 5 pm on the wedding day. Checked on the client so
 * cached pages still show it on time; it renders nothing on the server and before then.
 */
export function ProgramButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      const wait = PROGRAM_BUTTON_START - Date.now();
      if (wait <= 0) {
        setVisible(true);
      } else if (wait < MAX_TIMEOUT) {
        timer = setTimeout(check, wait);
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
      View the program
      <span aria-hidden="true" className="guest-program-button-arrow">
        →
      </span>
    </Link>
  );
}
