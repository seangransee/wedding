"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import {
  autoOpenProgramIndex,
  currentProgramIndex,
  programPhotosDue,
  type ProgramItem,
  type ProgramLink,
  type ProgramNotice,
} from "@/lib/program";
import { PhotosBar } from "./photos-bar";
import { ProgramDetails } from "./program-details";
import { UnpluggedNotice } from "./unplugged-notice";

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
/** A subtitle's `[label](/path)` links: real links on rows that don't expand, plain text inside a row's button. */
function subtitleText(line: string, links: boolean): ReactNode {
  return line.split(/(\[[^\]]+\]\([^)\s]+\))/).map((part, index) => {
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (!link) return <Fragment key={index}>{part}</Fragment>;
    return links ? (
      <a key={index} className="program-subtitle-link" href={link[2]}>
        {link[1]}
      </a>
    ) : (
      <Fragment key={index}>{link[1]}</Fragment>
    );
  });
}

export function ProgramTimeline({
  items,
  notice,
  photos,
  simulatedNow,
}: {
  items: ProgramItem[];
  /** The unplugged-ceremony pop-up. */
  notice: ProgramNotice;
  /** The shared photo album, fixed to the bottom of the page from cocktail hour on. */
  photos: ProgramLink;
  simulatedNow?: number;
}) {
  const baseId = useId();
  const tick = useSyncExternalStore(subscribeTick, getTick, getServerSnapshot);
  const loaded = useSyncExternalStore(subscribeNever, getLoadedAt, getServerSnapshot);
  // One section open at a time. undefined until the guest taps one: until then the auto-opened section shows.
  const [chosen, setChosen] = useState<number | null | undefined>(undefined);
  // The open section above a newly tapped one, which closes without animating.
  const [instant, setInstant] = useState<number | null>(null);
  // Where the tapped row was on screen, to keep it under the guest's finger as the section above it closes.
  const anchor = useRef<{ index: number; top: number } | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  useLayoutEffect(() => {
    const tapped = anchor.current;
    anchor.current = null;
    const row = tapped && listRef.current?.children[tapped.index];
    if (!tapped || !row) return;
    const shift = row.getBoundingClientRect().top - tapped.top;
    if (Math.abs(shift) > 1) window.scrollBy(0, shift);
  }, [chosen]);

  const now = simulatedNow ?? (tick === null ? null : tick * TICK_MS);
  const openedAt = simulatedNow ?? loaded;
  const current = now === null ? -1 : currentProgramIndex(items, new Date(now));
  const autoOpen = openedAt === null ? -1 : autoOpenProgramIndex(items, new Date(openedAt));
  const openIndex = chosen === undefined ? autoOpen : chosen;

  function toggle(index: number, event: MouseEvent<HTMLButtonElement>) {
    const opening = index !== openIndex;
    anchor.current = { index, top: event.currentTarget.getBoundingClientRect().top };
    setInstant(opening && openIndex !== null && openIndex !== -1 && openIndex < index ? openIndex : null);
    setChosen(opening ? index : null);
  }

  return (
    <>
      <UnpluggedNotice notice={notice} now={now} />
      <ol className="program-timeline" ref={listRef}>
        {items.map((item, index) => {
          const { clock, period } = splitTime(item.time);
          const state = current === -1 ? undefined : index < current ? "past" : index === current ? "now" : undefined;
          const expandable = item.details.length > 0;
          const open = expandable && index === openIndex;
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
                    {subtitleText(line, !expandable)}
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
              data-instant={index === instant || undefined}
            >
              <h3 className="program-item-heading">
                {expandable ? (
                  <button
                    type="button"
                    className="program-row"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={(event) => toggle(index, event)}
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
                      <ProgramDetails details={item.details} />
                    </div>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      {now !== null && programPhotosDue(now) ? <PhotosBar link={photos} /> : null}
    </>
  );
}
