"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { autoOpenProgramIndex, currentProgramIndex, type ProgramItem } from "@/lib/program";

const TICK_MS = 30_000;

// When this page was opened (null while rendering on the server), so auto-open happens once, on load.
let loadedAt: number | null = null;
const getLoadedAt = () => (loadedAt ??= Date.now());
const subscribeNever = () => () => {};

function subscribeTick(onChange: () => void) {
  const interval = window.setInterval(onChange, TICK_MS);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(interval);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// A 30-second bucket, so the snapshot stays stable between renders.
const getTick = () => Math.floor(Date.now() / TICK_MS);
const getServerSnapshot = () => null;

function splitTime(time: string) {
  const match = /^(.*?)\s*(am|pm)$/i.exec(time.trim());
  return match ? { clock: match[1], period: match[2].toLowerCase() } : { clock: time, period: "" };
}

/**
 * `simulatedNow` (ms) replaces the real clock, for /program-admin's time scrubber: the timeline shows that moment
 * as if the page had just been opened then.
 */
export function ProgramTimeline({ items, simulatedNow }: { items: ProgramItem[]; simulatedNow?: number }) {
  const baseId = useId();
  const tick = useSyncExternalStore(subscribeTick, getTick, getServerSnapshot);
  const loaded = useSyncExternalStore(subscribeNever, getLoadedAt, getServerSnapshot);
  // One section open at a time. undefined until the guest taps one: until then the auto-opened section shows.
  const [chosen, setChosen] = useState<number | null | undefined>(undefined);

  const now = simulatedNow ?? (tick === null ? null : tick * TICK_MS);
  const openedAt = simulatedNow ?? loaded;
  const current = now === null ? -1 : currentProgramIndex(items, new Date(now));
  const autoOpen = openedAt === null ? -1 : autoOpenProgramIndex(items, new Date(openedAt));

  return (
    <ol className="program-timeline">
      {items.map((item, index) => {
        const { clock, period } = splitTime(item.time);
        const state = current === -1 ? undefined : index < current ? "past" : index === current ? "now" : undefined;
        const expandable = item.details.length > 0;
        const open = expandable && index === (chosen === undefined ? autoOpen : chosen);
        const panelId = `${baseId}-${index}`;

        const row = (
          <>
            <span className="program-time">
              {clock}
              {period ? <span className="program-period"> {period}</span> : null}
            </span>
            <span className="program-heading-text">
              <span className="program-title">{item.title}</span>
              {item.subtitle.map((line) => (
                <span key={line} className="program-subtitle">
                  {line}
                </span>
              ))}
            </span>
            {expandable ? <span className="program-toggle" aria-hidden="true" /> : null}
          </>
        );

        return (
          <li
            key={`${item.time}-${item.title}`}
            className="program-item"
            data-state={state}
            data-expandable={expandable || undefined}
            data-open={open || undefined}
          >
            <h3 className="program-item-heading">
              {expandable ? (
                <button
                  type="button"
                  className="program-row"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setChosen(open ? null : index)}
                >
                  {row}
                </button>
              ) : (
                <span className="program-row">{row}</span>
              )}
            </h3>
            {expandable ? (
              <div className="program-panel" id={panelId} role="region" aria-label={item.title} inert={!open}>
                <div className="program-panel-inner">
                  <div className="program-panel-body">
                    {item.details.map((detail, detailIndex) =>
                      detail.type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element -- a small static asset; keep it off /_next/image
                        <img
                          key={detailIndex}
                          className="program-photo"
                          src={detail.src}
                          alt={detail.alt}
                        />
                      ) : (
                        <p key={detailIndex} className="program-detail-text">
                          {detail.text}
                        </p>
                      ),
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
