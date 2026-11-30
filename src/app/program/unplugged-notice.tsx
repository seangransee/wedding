"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { unpluggedNoticeDue, type ProgramNotice } from "@/lib/program";

const STORAGE_KEY = "program-unplugged-acknowledged";
const CHANGE_EVENT = "program-unplugged-change";

// Kept in memory too, in case the browser refuses localStorage (some private modes).
let acknowledgedInMemory = false;

function readAcknowledged() {
  if (acknowledgedInMemory) return true;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function setAcknowledged(value: boolean) {
  acknowledgedInMemory = value;
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, "1");
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Memory alone will do for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** For /program-admin: forget the acknowledgement so the notice shows again. */
export function resetUnpluggedAcknowledgement() {
  setAcknowledged(false);
}

/**
 * Before 5:30 pm on the wedding day (and any day before it), the program opens behind this notice until the guest
 * taps "I acknowledge". Remembered in localStorage. `now` is null while rendering on the server.
 */
export function UnpluggedNotice({ notice, now }: { notice: ProgramNotice; now: number | null }) {
  // On the server, treat it as acknowledged so nothing renders until the browser can check.
  const acknowledged = useSyncExternalStore(subscribe, readAcknowledged, () => true);
  const show = now !== null && !acknowledged && unpluggedNoticeDue(now);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (show && !dialog.open) dialog.showModal();
    if (!show && dialog.open) dialog.close();
  }, [show]);

  return (
    <dialog
      ref={dialogRef}
      className="program-unplugged"
      aria-labelledby="program-unplugged-title"
      // The only way out is the button: no Escape, no tapping outside.
      onCancel={(event) => event.preventDefault()}
      {...{ closedby: "none" }}
    >
      {show ? (
        <div className="program-unplugged-card">
          <svg className="program-unplugged-icon" viewBox="0 0 48 48" aria-hidden="true">
            <rect x="15" y="6" width="18" height="36" rx="3.5" />
            <path d="M21.5 10.5h5" />
            <path d="M9 41 39 7" />
          </svg>
          <h2 className="program-unplugged-title" id="program-unplugged-title">
            {notice.title}
          </h2>
          {notice.body.map((line) => (
            <p key={line} className="program-unplugged-body">
              {line}
            </p>
          ))}
          <button type="button" className="program-unplugged-button" autoFocus onClick={() => setAcknowledged(true)}>
            I acknowledge
          </button>
        </div>
      ) : null}
    </dialog>
  );
}
