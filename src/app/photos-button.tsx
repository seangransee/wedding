"use client";

import { useEffect, useState } from "react";
import { programMinutes, programMomentAt, programPhotosDue, UNPLUGGED_UNTIL_MINUTES } from "@/lib/program";
import type { ProgramLink } from "@/lib/program";

const PHOTOS_START = programMomentAt(UNPLUGGED_UNTIL_MINUTES).getTime();
// setTimeout misfires past ~24.8 days; further out, the visibility check below catches it.
const MAX_TIMEOUT = 2 ** 31 - 1;

/**
 * A "Share your photos" card in the sticky nav from 5:30 pm on the wedding day (after the ceremony) onward, linking to
 * the shared album from `content/program-photos.md`, in the same look as the program card. Checked on the client so
 * cached pages show it on time; it renders nothing on the server and before then.
 */
export function PhotosButton({ link }: { link: ProgramLink }) {
  const [visible, setVisible] = useState(false);
  const [tonight, setTonight] = useState(true);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      const now = Date.now();
      setVisible(programPhotosDue(now));
      setTonight(programMinutes(new Date(now)) !== null);
      if (now < PHOTOS_START && PHOTOS_START - now < MAX_TIMEOUT) {
        timer = setTimeout(check, PHOTOS_START - now);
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
    <a href={link.href} target="_blank" rel="noopener noreferrer" className="guest-program-button guest-photos-button">
      <svg className="guest-photos-button-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1.4-2h5.6l1.4 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
        <circle cx="12" cy="12.75" r="3.4" />
      </svg>
      <span className="guest-program-button-text">
        <span className="guest-program-button-eyebrow">{tonight ? "Tonight" : "December 12"}</span>
        <span className="guest-program-button-label">{link.label}</span>
      </span>
      <span aria-hidden="true" className="guest-program-button-arrow">
        →
      </span>
    </a>
  );
}
