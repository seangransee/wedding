"use client";

import { useState } from "react";
import {
  autoOpenProgramIndex,
  currentProgramIndex,
  formatProgramMinutes,
  programMomentAt,
  UNPLUGGED_UNTIL_MINUTES,
  type ProgramItem,
  type ProgramLink,
  type ProgramNotice,
} from "@/lib/program";
import { ProgramSheet } from "../program/program-sheet";
import { ProgramTimeline } from "../program/program-timeline";
import { resetUnpluggedAcknowledgement } from "../program/unplugged-notice";

// The scrubber's range on Dec 12, in minutes after midnight: 4:00 pm to 12:30 am.
const START = 16 * 60;
const END = 24 * 60 + 30;
const STEP = 5;

export function ProgramAdminClient({
  items,
  notice,
  photos,
}: {
  items: ProgramItem[];
  notice: ProgramNotice;
  photos: ProgramLink;
}) {
  const [minutes, setMinutes] = useState(16 * 60 + 30);
  const moment = programMomentAt(minutes);
  const current = currentProgramIndex(items, moment);
  const autoOpen = autoOpenProgramIndex(items, moment);
  const starts = [...new Set(items.map((item) => item.startMinutes))].filter((start) => start >= START && start <= END);
  const previous = [...starts].reverse().find((start) => start < minutes);
  const next = starts.find((start) => start > minutes);

  return (
    <>
      <ProgramSheet className="program-page-admin">
        {/* Remount when the open section changes, so the timeline shows what a guest opening the page then would see. */}
        <ProgramTimeline key={`${current}-${autoOpen}`} items={items} notice={notice} photos={photos} simulatedNow={moment.getTime()} />
      </ProgramSheet>

      <div className="program-scrubber" role="group" aria-label="Simulated time">
        <div className="program-scrubber-inner">
          <div className="program-scrubber-readout">
            <span className="program-scrubber-label">Simulating Dec 12</span>
            <output className="program-scrubber-time" htmlFor="program-scrubber-range">
              {formatProgramMinutes(minutes)}
            </output>
            <span className="program-scrubber-event">{current === -1 ? "Before / after" : items[current].title}</span>
            <button
              type="button"
              className="program-scrubber-replay"
              title="Show the unplugged-ceremony pop-up again"
              onClick={() => {
                // The notice only shows before 5:30 pm, so jump back to seating if the scrubber is past it.
                if (minutes >= UNPLUGGED_UNTIL_MINUTES) setMinutes(16 * 60 + 30);
                resetUnpluggedAcknowledgement();
              }}
            >
              Replay notice
            </button>
          </div>
          <div className="program-scrubber-controls">
            <button
              type="button"
              className="program-scrubber-step"
              aria-label="Previous event"
              disabled={previous === undefined}
              onClick={() => previous !== undefined && setMinutes(previous)}
            >
              ‹
            </button>
            <div className="program-scrubber-track">
              <input
                id="program-scrubber-range"
                type="range"
                min={START}
                max={END}
                step={STEP}
                value={minutes}
                onChange={(event) => setMinutes(Number(event.target.value))}
                aria-valuetext={formatProgramMinutes(minutes)}
              />
              <div className="program-scrubber-ticks" aria-hidden="true">
                {starts.map((start) => (
                  <span key={start} style={{ left: `${((start - START) / (END - START)) * 100}%` }} />
                ))}
              </div>
            </div>
            <button
              type="button"
              className="program-scrubber-step"
              aria-label="Next event"
              disabled={next === undefined}
              onClick={() => next !== undefined && setMinutes(next)}
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
