// Table number inserts (5 x 7 in cards for the acrylic frames on each table), shared by the
// /admin/table-inserts page and its PDF export. Each card shows a table's number label and its name
// label (a city, like "Munich, Germany") from one seating chart version, with a photo of Sean and Lexi
// from that place. Photos in public/table-inserts/ are uncropped (1800px on the long side, no metadata); each
// card shows a square crop of its photo, saved per photo in wedding_table_insert_crops and edited on the page.

import type { SeatingLabel } from "./seating-labels";
import type { SeatingTable } from "./seating";

export type TableInsertPlace = {
  /** ISO 3166-1 alpha-2 code for the flag emoji. */
  flag: string;
  /** File in public/table-inserts/. */
  photo: string;
  /** The file's pixel size (checked by the tests): crops are stored as fractions of it. */
  width: number;
  height: number;
};

/**
 * Flag and photo for each city name used as a table name in the seating chart. Keys match the label text
 * exactly. A name not listed here still gets a card: a gray box instead of the photo and no flag.
 */
export const TABLE_INSERT_PLACES: Record<string, TableInsertPlace> = {
  "Bangkok, Thailand": { flag: "TH", photo: "bangkok-songkran.jpg", width: 1350, height: 1800 },
  "Chiang Mai, Thailand": { flag: "TH", photo: "chiang-mai.jpg", width: 1800, height: 1350 },
  "George Town, Malaysia": { flag: "MY", photo: "george-town-night.jpg", width: 1350, height: 1800 },
  "Gili Air, Indonesia": { flag: "ID", photo: "gili-air-horses.jpg", width: 1012, height: 1800 },
  "Hoi An, Vietnam": { flag: "VN", photo: "hoi-an-lanterns.jpg", width: 1800, height: 1350 },
  "Hong Kong": { flag: "HK", photo: "hong-kong-sevens.jpg", width: 1350, height: 1800 },
  "Istanbul, Turkey": { flag: "TR", photo: "istanbul-blue-mosque.jpg", width: 1350, height: 1800 },
  "Jammu, India": { flag: "IN", photo: "jammu-wedding.jpg", width: 1800, height: 1350 },
  "Kyoto, Japan": { flag: "JP", photo: "kyoto.jpg", width: 1800, height: 1350 },
  "Luang Prabang, Laos": { flag: "LA", photo: "luang-prabang.jpg", width: 1800, height: 1350 },
  "Mexico City, Mexico": { flag: "MX", photo: "mexico-city-lucha.jpg", width: 1350, height: 1800 },
  "Montréal, Canada": { flag: "CA", photo: "montreal-sunrise.jpg", width: 1800, height: 1350 },
  "Moscow, Russia": { flag: "RU", photo: "moscow.jpg", width: 1350, height: 1800 },
  "Munich, Germany": { flag: "DE", photo: "munich-oktoberfest.jpg", width: 1350, height: 1800 },
  "Paris, France": { flag: "FR", photo: "paris.jpg", width: 1800, height: 1350 },
  "Positano, Italy": { flag: "IT", photo: "amalfi-coast.jpg", width: 1350, height: 1800 },
  "Prague, Czechia": { flag: "CZ", photo: "prague-clock.jpg", width: 1350, height: 1800 },
  "San Francisco, California": { flag: "US", photo: "san-francisco.jpg", width: 1350, height: 1800 },
  "Seoul, South Korea": { flag: "KR", photo: "seoul-lanterns.jpg", width: 1800, height: 1350 },
  "Sofia, Bulgaria": { flag: "BG", photo: "sofia-cathedral.jpg", width: 1100, height: 1531 },
  "Suzhou, China": { flag: "CN", photo: "suzhou.jpg", width: 1200, height: 1800 },
};

/**
 * A square crop of a photo: its left and top edges as fractions of the photo's width and height, and its side as
 * a fraction of the photo's shorter side (1 = as big as the photo allows).
 */
export type TableInsertCrop = { x: number; y: number; size: number };

/** The smallest crop: a fifth of the shorter side, so a crop never zooms in past what prints sharply. */
export const MIN_TABLE_INSERT_CROP_SIZE = 0.2;

export type TableInsertPhoto = {
  /** File name in public/table-inserts/, the key crops are saved under. */
  file: string;
  /** Public URL path. */
  src: string;
  width: number;
  height: number;
  crop: TableInsertCrop;
};

export type TableInsert = {
  number: string;
  /** The table's name label, or "" when it has none yet (the card then leaves the city line empty). */
  city: string;
  flag: string | null;
  /** null for a gray box. */
  photo: TableInsertPhoto | null;
};

/** The biggest square, centered. */
export function defaultTableInsertCrop(width: number, height: number): TableInsertCrop {
  const side = Math.min(width, height);
  return { x: (width - side) / 2 / width, y: (height - side) / 2 / height, size: 1 };
}

/** Keeps a crop's size in range and the square inside the photo. */
export function clampTableInsertCrop(crop: TableInsertCrop, width: number, height: number): TableInsertCrop {
  const size = Math.min(1, Math.max(MIN_TABLE_INSERT_CROP_SIZE, Number.isFinite(crop.size) ? crop.size : 1));
  const side = size * Math.min(width, height);
  const clamp = (value: number, max: number) => Math.min(max, Math.max(0, Number.isFinite(value) ? value : 0));
  return { x: clamp(crop.x, (width - side) / width), y: clamp(crop.y, (height - side) / height), size };
}

/** The crop in whole pixels of the photo, for cutting it out on the server. */
export function tableInsertCropPixels(crop: TableInsertCrop, width: number, height: number) {
  const side = Math.min(width, height, Math.round(crop.size * Math.min(width, height)));
  return {
    left: Math.min(width - side, Math.max(0, Math.round(crop.x * width))),
    top: Math.min(height - side, Math.max(0, Math.round(crop.y * height))),
    side,
  };
}

/** Position of the whole photo inside a square box (overflow hidden) so the box shows just the crop. */
export function tableInsertCropStyle(crop: TableInsertCrop, width: number, height: number) {
  const side = crop.size * Math.min(width, height);
  const percent = (value: number) => `${(value * 100).toFixed(4)}%`;
  return {
    width: percent(width / side),
    height: percent(height / side),
    left: percent((-crop.x * width) / side),
    top: percent((-crop.y * height) / side),
  };
}

/** The flag emoji for an ISO alpha-2 code ("DE" -> 🇩🇪). */
export function flagEmoji(code: string) {
  return [...code.toUpperCase()].map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join("");
}

/** The place whose photo is this file. */
export function tableInsertPlaceForPhoto(file: string) {
  return Object.values(TABLE_INSERT_PLACES).find((place) => place.photo === file) ?? null;
}

/** Twemoji's 72px PNG for a flag (CC-BY 4.0), used by the PDF, which can't draw color emoji fonts. */
export function twemojiFlagUrl(code: string) {
  const points = [...flagEmoji(code)].map((c) => c.codePointAt(0)!.toString(16)).join("-");
  return `https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/${points}.png`;
}

/** Numbers in numeric order ("2" before "10"), then anything else ("Sexi") alphabetically. */
export function compareTableNumbers(a: string, b: string) {
  const na = /^\d+$/.test(a) ? Number(a) : null;
  const nb = /^\d+$/.test(b) ? Number(b) : null;
  if (na !== null && nb !== null) return na - nb;
  if (na !== null) return -1;
  if (nb !== null) return 1;
  return a.localeCompare(b);
}

/**
 * One insert per table that has a number label, in table-number order. A table with more than one number or
 * name label uses the oldest of each (the seating chart flags the duplicates in red).
 */
export function buildTableInserts(
  tables: readonly Pick<SeatingTable, "id">[],
  labels: readonly Pick<SeatingLabel, "kind" | "value" | "tableId" | "createdAt">[],
  /** Saved crops by photo file; a photo without one is centered. */
  crops: Readonly<Record<string, TableInsertCrop>> = {},
): TableInsert[] {
  const oldest = (tableId: string, kind: SeatingLabel["kind"]) =>
    labels
      .filter((label) => label.tableId === tableId && label.kind === kind && label.value.trim())
      .sort((a, b) => a.createdAt - b.createdAt)[0]?.value.trim() ?? "";
  return tables
    .map((table) => ({ number: oldest(table.id, "number"), city: oldest(table.id, "name") }))
    .filter((insert) => insert.number)
    .map(({ number, city }) => {
      const place = TABLE_INSERT_PLACES[city];
      const saved = place && crops[place.photo];
      return {
        number,
        city,
        flag: place?.flag ?? null,
        photo: place
          ? {
            file: place.photo,
            src: `/table-inserts/${place.photo}`,
            width: place.width,
            height: place.height,
            crop: saved
              ? clampTableInsertCrop(saved, place.width, place.height)
              : defaultTableInsertCrop(place.width, place.height),
          }
          : null,
      };
    })
    .sort((a, b) => compareTableNumbers(a.number, b.number));
}
