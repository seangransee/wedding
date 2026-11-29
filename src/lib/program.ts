// The wedding-day program at /program: parses content/program.md and works out which event is happening now.

export type ProgramItem = {
  title: string;
  /** The time line as written, e.g. "4:30 pm". */
  time: string;
  /** Minutes after midnight at the start of the wedding day (past midnight counts on, e.g. 12:15 am = 1455). */
  startMinutes: number;
  /** Lines right under the time, shown small under the title (e.g. "Set 1"). */
  subtitle: string[];
  /** What the event expands to show. Events without details don't expand. */
  details: ProgramDetail[];
};

export type ProgramDetail = { type: "text"; text: string } | { type: "image"; src: string; alt: string };

const IMAGE_PATTERN = /^!\[([^\]]*)\]\(\s*(\S+?)\s*\)$/;

/** The wedding day in Chicago, and when the evening ends (midnight). */
export const PROGRAM_DATE = "2026-12-12";
export const PROGRAM_END_MINUTES = 24 * 60;
const PROGRAM_TIME_ZONE = "America/Chicago";

const TIME_PATTERN = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i;

/** "4:30 pm" -> 990. Times before 4 am belong to the night after the wedding day. */
export function parseProgramTime(value: string): number | null {
  const match = TIME_PATTERN.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  if (hour < 1 || hour > 12 || minute > 59) return null;
  const hour24 = (hour % 12) + (match[3].toLowerCase() === "pm" ? 12 : 0);
  const minutes = hour24 * 60 + minute;
  return hour24 < 4 ? minutes + 24 * 60 : minutes;
}

/**
 * Each `###` heading is an event title. The first line under it is its time ("5:00 pm") and any lines directly
 * below the time are its subtitle. After a blank line, each paragraph is part of the event's expandable details:
 * text, or an image written as `![Description](/path/to/image.webp)`.
 */
export function parseProgram(markdown: string): ProgramItem[] {
  const items: ProgramItem[] = [];
  const blocks = markdown.replace(/\r\n/g, "\n").split(/^###\s+/m).slice(1);

  for (const block of blocks) {
    const [heading, ...rest] = block.split("\n");
    const title = heading.trim();
    const paragraphs = rest
      .join("\n")
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
    const [timeLine = "", ...subtitle] = (paragraphs[0] ?? "").split("\n").map((line) => line.trim());
    const startMinutes = parseProgramTime(timeLine);
    if (startMinutes === null) {
      throw new Error(`content/program.md: "${title}" needs a time like "5:00 pm" as its first line.`);
    }
    const details = paragraphs.slice(1).map((paragraph): ProgramDetail => {
      const text = paragraph.replace(/\s*\n\s*/g, " ");
      const image = IMAGE_PATTERN.exec(text);
      return image ? { type: "image", alt: image[1], src: image[2] } : { type: "text", text };
    });
    items.push({ title, time: timeLine, startMinutes, subtitle: subtitle.filter(Boolean), details });
  }

  return items;
}

/** Minutes into the wedding day for `now` in Chicago, or null when it isn't the wedding day (or that night). */
export function programMinutes(now: Date): number | null {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: PROGRAM_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  if (date === PROGRAM_DATE) return minutes;
  const nextDay = new Date(`${PROGRAM_DATE}T12:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  if (date === nextDay.toISOString().slice(0, 10) && minutes < 4 * 60) return minutes + 24 * 60;
  return null;
}

/** Index of the event happening at `now`: the last one that has started, until the evening ends. -1 otherwise. */
export function currentProgramIndex(items: ProgramItem[], now: Date): number {
  const minutes = programMinutes(now);
  if (minutes === null || minutes >= PROGRAM_END_MINUTES) return -1;
  let current = -1;
  items.forEach((item, index) => {
    if (item.startMinutes <= minutes) current = index;
  });
  return current;
}

/**
 * The event to open when the page loads: the one happening now if it has details, otherwise the next one if it
 * does (so the ceremony is open from when seating begins). -1 when nothing should open.
 */
export function autoOpenProgramIndex(items: ProgramItem[], now: Date): number {
  const current = currentProgramIndex(items, now);
  if (current === -1) return -1;
  if (items[current].details.length > 0) return current;
  return items[current + 1]?.details.length ? current + 1 : -1;
}

/** The moment `minutes` into the wedding day in Chicago (CST, UTC-6, in December). */
export function programMomentAt(minutes: number): Date {
  const [year, month, day] = PROGRAM_DATE.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 6, 0) + minutes * 60_000);
}

/** 1005 -> "4:45 PM", 1440 -> "12:00 AM". */
export function formatProgramMinutes(minutes: number): string {
  const hour24 = Math.floor(minutes / 60) % 24;
  const minute = minutes % 60;
  return `${hour24 % 12 || 12}:${String(minute).padStart(2, "0")} ${hour24 < 12 ? "AM" : "PM"}`;
}
