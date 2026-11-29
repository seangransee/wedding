"use client";

import { useSyncExternalStore } from "react";
import { currentProgramIndex, type ProgramItem } from "@/lib/program";

const TICK_MS = 30_000;

function subscribe(onChange: () => void) {
  const interval = window.setInterval(onChange, TICK_MS);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(interval);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// A 30-second bucket, so the snapshot stays stable between renders.
const getTick = () => Math.floor(Date.now() / TICK_MS);
const getServerTick = () => null;

function splitTime(time: string) {
  const match = /^(.*?)\s*(am|pm)$/i.exec(time.trim());
  return match ? { clock: match[1], period: match[2].toLowerCase() } : { clock: time, period: "" };
}

export function ProgramTimeline({ items }: { items: ProgramItem[] }) {
  const tick = useSyncExternalStore(subscribe, getTick, getServerTick);
  const current = tick === null ? -1 : currentProgramIndex(items, new Date(tick * TICK_MS));

  return (
    <ol className="program-timeline">
      {items.map((item, index) => {
        const { clock, period } = splitTime(item.time);
        const state = current === -1 ? undefined : index < current ? "past" : index === current ? "now" : undefined;
        return (
          <li key={`${item.time}-${item.title}`} className="program-item" data-state={state}>
            <p className="program-time">
              {clock}
              {period ? <span className="program-period"> {period}</span> : null}
            </p>
            <div className="program-detail">
              <h3 className="program-title">
                {item.title}
                {state === "now" ? <span className="program-now">Now</span> : null}
              </h3>
              {item.notes.map((note) => (
                <p key={note} className="program-note">
                  {note}
                </p>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
