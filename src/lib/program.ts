// The wedding-day program at /program: parses content/program.md and works out which event is happening now.

export type ProgramItem = {
  title: string;
  /** The time line as written, e.g. "4:30 pm". */
  time: string;
  /** Minutes after midnight at the start of the wedding day (past midnight counts on, e.g. 12:15 am = 1455). */
  startMinutes: number;
  notes: string[];
};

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
 * Each `###` heading is an event title. The first paragraph under it is its time ("5:00 pm"); any later
 * paragraphs are notes.
 */
export function parseProgram(markdown: string): ProgramItem[] {
  const items: ProgramItem[] = [];
  const blocks = markdown.replace(/\r\n/g, "\n").split(/^###\s+/m).slice(1);

  for (const block of blocks) {
    const [heading, ...rest] = block.split("\n");
    const paragraphs = rest
      .join("\n")
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
      .filter(Boolean);
    const [time = "", ...notes] = paragraphs;
    const startMinutes = parseProgramTime(time);
    if (startMinutes === null) {
      throw new Error(`content/program.md: "${heading.trim()}" needs a time like "5:00 pm" as its first line.`);
    }
    items.push({ title: heading.trim(), time, startMinutes, notes });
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
