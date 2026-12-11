// The wedding-day program at /program: parses content/program.md and works out which event is happening now.

export type ProgramItem = {
  title: string;
  /** The time line as written, e.g. "4:30 pm". */
  time: string;
  /** Minutes after midnight at the start of the wedding day (past midnight counts on, e.g. 12:15 am = 1455). */
  startMinutes: number;
  /** Lines right under the time, shown small under the title (e.g. "First set"). */
  subtitle: string[];
  /** What the event expands to show. Events without details don't expand. */
  details: ProgramDetail[];
};

export type ProgramMeal = "beef" | "fish" | "vegetarian";

/**
 * One line of a details list: "Role: Name" (label above the names) or "Name — note" (note below). `meal` marks the
 * dinner entrées (`{beef}`, `{fish}`, and `{veg}` in the same list), so a logged-in guest sees just their choices.
 */
export type ProgramListItem = {
  label: string;
  names: string[];
  note: string;
  paw: boolean;
  vegetarian: boolean;
  meal?: ProgramMeal;
};

/** What one person in a logged-in guest's party chose: their place-card name, entrée and dietary notes. */
/** One attending person's choices. `name` is null for a party of one, whose line shows no name. */
export type ProgramMealSelection = { name: string | null; meal: ProgramMeal | null; dietaryNotes: string };

/** A link with a small note, e.g. the shared photo album bar (from its own Markdown file). */
export type ProgramLink = { href: string; label: string; note: string };

/** A boxed notice: the unplugged-ceremony note in the details, and the pop-up (from its own Markdown file). */
export type ProgramNotice = { title: string; body: string[] };

export type ProgramDetail =
  | { type: "text"; text: string }
  | { type: "image"; src: string; alt: string }
  | { type: "heading"; text: string }
  | { type: "link"; label: string; href: string }
  | { type: "list"; style: "roles" | "names"; items: ProgramListItem[]; caption?: string }
  | { type: "selections"; items: { name: string | null; dish: ProgramListItem | null; dietaryNotes: string }[] }
  | ({ type: "notice" } & ProgramNotice);

export type ProgramContent = {
  /** What `{wedding-party}` in the details stands for: the wedding party's roles and names. */
  weddingParty?: ProgramListItem[];
};

const IMAGE_PATTERN = /^!\[([^\]]*)\]\(\s*(\S+?)\s*\)$/;
const LINK_PATTERN = /^\[([^\]]+)\]\(\s*(\S+?)\s*\)$/;
const MARKER_TOKEN = /\s*\{(?:paw|veg|beef|fish)\}\s*/g;

/** The wedding day in Chicago, and when the evening ends (2 am, after the midnight afterparty). */
export const PROGRAM_DATE = "2026-12-12";
export const PROGRAM_END_MINUTES = 26 * 60;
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

/** "- Officiant: Stephanie Nader", "- Nala — Ring Bearer {paw}" style list lines. */
export function parseProgramListItem(line: string): ProgramListItem {
  const raw = line.replace(/^[-*]\s+/, "").trim();
  const paw = /\{paw\}/.test(raw);
  const vegetarian = /\{veg\}/.test(raw);
  const meal = /\{beef\}/.test(raw) ? "beef" : /\{fish\}/.test(raw) ? "fish" : null;
  const text = raw.replace(MARKER_TOKEN, " ").trim();
  const role = /^([^:*]+):\s+(.+)$/.exec(text);
  const item: ProgramListItem = role
    ? { label: role[1].trim(), names: [role[2].trim()], note: "", paw, vegetarian }
    : (() => {
        const [name, ...note] = text.split(/\s+[—–-]\s+/);
        return { label: "", names: [name.trim()], note: note.join(" — ").trim(), paw, vegetarian };
      })();
  return meal ? { ...item, meal } : item;
}

/** Group the wedding party by title, in order, e.g. two Groomsman entries become one "Groomsmen" line. */
export function weddingPartyRoles(members: { name: string; title: string }[]): ProgramListItem[] {
  const roles = new Map<string, string[]>();
  for (const { name, title } of members) {
    if (!title || /^officiant$/i.test(title)) continue;
    roles.set(title, [...(roles.get(title) ?? []), name]);
  }
  return [...roles].map(([title, names]) => ({
    label: names.length > 1 ? (/man$/i.test(title) ? title.replace(/man$/i, "men") : `${title}s`) : title,
    names,
    note: "",
    paw: false,
    vegetarian: false,
  }));
}

/**
 * Append `next` to `items`. An entry with the same role and names as an earlier one replaces it and moves to its own
 * place in `next`, so the list after `{wedding-party}` can both restyle a member (program.md's "Ring Bearer: Nala {paw}"
 * adds the paw instead of repeating her) and reorder them (the children under the groomsmen and bridesmaids).
 */
function mergeListItems(items: ProgramListItem[], next: ProgramListItem[]): ProgramListItem[] {
  const merged = [...items];
  for (const item of next) {
    const index = merged.findIndex(
      (existing) => existing.label === item.label && existing.names.join("\n") === item.names.join("\n"),
    );
    if (index >= 0 && item.label) merged.splice(index, 1);
    merged.push(item);
  }
  return merged;
}

/** A notice file: a `##` title, then paragraphs. */
export function parseProgramNotice(markdown: string): ProgramNotice {
  const paragraphs = markdown
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim().replace(/\s*\n\s*/g, " "))
    .filter(Boolean);
  const [heading = "", ...body] = paragraphs;
  return { title: heading.replace(/^#+\s*/, ""), body };
}

/** A link file: `[Label](https://...)` on its own line, then any paragraphs as its note. */
export function parseProgramLink(markdown: string): ProgramLink {
  const [first = "", ...rest] = markdown
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim().replace(/\s*\n\s*/g, " "))
    .filter(Boolean);
  const link = /^\[([^\]]+)\]\(\s*(\S+?)\s*\)$/.exec(first);
  if (!link) throw new Error(`A program link file must start with a line like "[Label](https://...)".`);
  return { label: link[1].trim(), href: link[2], note: rest.join(" ") };
}

function parseDetail(paragraph: string, content: ProgramContent): ProgramDetail | null {
  const lines = paragraph.split("\n").map((line) => line.trim());
  const isItem = (line: string) => /^[-*]\s+/.test(line);
  // A list, optionally under a one-line caption (two captioned lists in a row sit side by side).
  const captioned = lines.length > 1 && !isItem(lines[0]) && lines.slice(1).every(isItem);
  if (captioned || lines.every(isItem)) {
    let items = lines.slice(captioned ? 1 : 0).map(parseProgramListItem);
    // The entrées: in a list with a {beef} or {fish} dish, the {veg} dish is the vegetarian entrée.
    if (items.some((item) => item.meal)) {
      items = items.map((item) => (!item.meal && item.vegetarian ? { ...item, meal: "vegetarian" } : item));
    }
    const style = items.every((item) => item.label) ? "roles" : "names";
    return captioned ? { type: "list", style, items, caption: lines[0] } : { type: "list", style, items };
  }
  if (lines.every((line) => line.startsWith(">"))) {
    return { type: "notice", ...parseProgramNotice(lines.map((line) => line.replace(/^>\s?/, "")).join("\n")) };
  }
  const text = lines.join(" ");
  if (text === "{wedding-party}") {
    return content.weddingParty?.length ? { type: "list", style: "roles", items: content.weddingParty } : null;
  }
  const heading = /^####\s+(.+)$/.exec(text);
  if (heading) return { type: "heading", text: heading[1].trim() };
  const link = LINK_PATTERN.exec(text);
  if (link) return { type: "link", label: link[1].trim(), href: link[2] };
  const image = IMAGE_PATTERN.exec(text);
  return image ? { type: "image", alt: image[1], src: image[2] } : { type: "text", text };
}

/**
 * Each `###` heading is an event title. The first line under it is its time ("5:00 pm") and any lines directly
 * below the time are its subtitle. After a blank line, each paragraph is part of the event's expandable details:
 * text; an image written as `![Description](/path/to/image.webp)`; a link on its own line as `[Label](/path)`; a `####` subheading; a `-` list of
 * "Role: Name" lines (shown as role over name) or "Name — note" lines (note under the name), optionally under a
 * one-line caption (two captioned lists in a row become side-by-side columns), where `{paw}` adds a
 * small paw print and `{veg}` a vegetarian mark; a `>` quote, its first line a title, for a framed note; or `{wedding-party}` for the wedding party's
 * roles (merged with a roles list right after it).
 */
export function parseProgram(markdown: string, content: ProgramContent = {}): ProgramItem[] {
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
    const details: ProgramDetail[] = [];
    for (const paragraph of paragraphs.slice(1)) {
      const detail = parseDetail(paragraph, content);
      const previous = details.at(-1);
      if (
        detail?.type === "list" &&
        previous?.type === "list" &&
        previous.style === detail.style &&
        !detail.caption &&
        !previous.caption
      ) {
        details[details.length - 1] = { ...previous, items: mergeListItems(previous.items, detail.items) };
      } else if (detail) {
        details.push(detail);
      }
    }
    items.push({ title, time: timeLine, startMinutes, subtitle: subtitle.filter(Boolean), details });
  }

  return items;
}

/** Newlines (and runs of spaces) in guest-typed text become single spaces. */
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * For a logged-in guest: the entrée list becomes just what their party chose, one line per person (two people who
 * chose the same dish each get their own line), with their dietary notes. With nothing chosen or noted, the full
 * menu stays. A party of one gets no name on their line (`name: null`).
 */
export function personalizeProgram(items: ProgramItem[], selections: ProgramMealSelection[]): ProgramItem[] {
  const people = selections
    .map((person) => ({
      ...person,
      name: person.name === null ? null : oneLine(person.name),
      dietaryNotes: oneLine(person.dietaryNotes),
    }))
    .filter((person) => person.meal || person.dietaryNotes);
  if (people.length === 0) return items;
  return items.map((item) => ({
    ...item,
    details: item.details.map((detail) => {
      if (detail.type !== "list" || !detail.items.some((dish) => dish.meal)) return detail;
      return {
        type: "selections",
        items: people.map((person) => ({
          name: person.name,
          dish: detail.items.find((dish) => person.meal && dish.meal === person.meal) ?? null,
          dietaryNotes: person.dietaryNotes,
        })),
      };
    }),
  }));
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
  // Before the evening starts (earlier that day, or any day before), open the first event.
  if (items.length && now.getTime() < programMomentAt(items[0].startMinutes).getTime()) {
    return items[0].details.length ? 0 : items[1]?.details.length ? 1 : -1;
  }
  const current = currentProgramIndex(items, now);
  if (current === -1) return -1;
  if (items[current].details.length > 0) return current;
  return items[current + 1]?.details.length ? current + 1 : -1;
}

/** The "View the program" link tops the public/invitation pages from 4:30 pm until midnight on the wedding day. */
export const PROGRAM_LINK_FROM_MINUTES = 16 * 60 + 30;
export const PROGRAM_LINK_UNTIL_MINUTES = 24 * 60;

export function programLinkDue(now: number): boolean {
  return (
    now >= programMomentAt(PROGRAM_LINK_FROM_MINUTES).getTime() &&
    now < programMomentAt(PROGRAM_LINK_UNTIL_MINUTES).getTime()
  );
}

/** The unplugged-ceremony notice pops up for anyone opening the program before cocktail hour (5:30 pm). */
export const UNPLUGGED_UNTIL_MINUTES = 17 * 60 + 30;

export function unpluggedNoticeDue(now: number): boolean {
  return now < programMomentAt(UNPLUGGED_UNTIL_MINUTES).getTime();
}

/** From cocktail hour (5:30 pm) on, phones are welcome: a bar at the bottom links to the shared photo album. */
export function programPhotosDue(now: number): boolean {
  return !unpluggedNoticeDue(now);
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
