import { readFile } from "node:fs/promises";
import path from "node:path";
import PDFDocument from "pdfkit";
import sharp from "sharp";
import { tableInsertCropPixels, twemojiFlagUrl, type TableInsert } from "./table-inserts";

// Draws the same card as src/app/admin/table-inserts/table-inserts.css. Every measurement below is in CSS
// pixels on the 480 x 672 px (5 x 7 in) card, copied from the page's layout, and P() turns them into PDF points.
const P = (px: number) => px * 0.75;
const CARD_W = 480;
const INK = "#1b4a32";
const SOFT = 0.45; // opacity of the fine rules and the photo's mat line
const EYEBROW = { size: 15, spacing: 4.8, baseline: 34.1, rule: 34, gap: 14, ruleY: 29.25 };
const NUMBER = { size: 124, spacing: -2.48, baseline: 137.5 };
const PHOTO = { x: 24, y: 166.69, size: 432, inset: 7 };
// The city line sits 12px above the card's bottom padding (the page's .table-insert-place lifts it the same
// amount); its baseline and the flag move with its (shrunk) size.
const PLACE = { size: 30, minSize: 18, bottom: 641, flagRatio: 0.7, gap: 10, maxWidth: 432 };
// Photos are cut to their crop and saved at about 250 dpi for the 4.35 in print: sharp enough for photo paper,
// and small enough that the whole PDF stays under Vercel's 4.5 MB response limit.
const PHOTO_PIXELS = 1100;

export type TableInsertPdfLayout = "5x7" | "letter";

const flagCache = new Map<string, Promise<Buffer | null>>();
function flagPng(code: string) {
  if (!flagCache.has(code)) {
    flagCache.set(code, fetch(twemojiFlagUrl(code), { signal: AbortSignal.timeout(5000) })
      .then(async (response) => (response.ok ? Buffer.from(await response.arrayBuffer()) : null))
      .catch(() => null)
      .then((png) => {
        if (!png) flagCache.delete(code); // try again next time
        return png;
      }));
  }
  return flagCache.get(code)!;
}

/**
 * One 5 x 7 in page per table ("5x7"), or one US Letter page per table with the card centered and a 1pt black
 * cut line just outside it ("letter"). The letter PDF starts with a test page: the first table with its
 * photo area left white.
 */
export async function makeTableInsertPdf(inserts: readonly TableInsert[], layout: TableInsertPdfLayout) {
  // TTFs, not the site's WOFF2s: PDFKit embeds WOFF2 glyphs blank.
  const [semibold, italic] = await Promise.all([
    readFile(path.join(process.cwd(), "public/fonts/CormorantGaramond-SemiBold.ttf")),
    readFile(path.join(process.cwd(), "public/fonts/CormorantGaramond-Italic.ttf")),
  ]);
  const photos = new Map<string, Buffer>();
  const flags = new Map<string, Buffer | null>();
  await Promise.all(inserts.map(async (insert) => {
    const photo = insert.photo;
    if (photo && !photos.has(photo.file)) {
      const { left, top, side } = tableInsertCropPixels(photo.crop, photo.width, photo.height);
      photos.set(photo.file, await sharp(path.join(process.cwd(), "public", photo.src))
        .extract({ left, top, width: side, height: side })
        .resize(Math.min(PHOTO_PIXELS, side))
        .jpeg({ quality: 78, mozjpeg: true })
        .toBuffer());
    }
    if (insert.flag && !flags.has(insert.flag)) flags.set(insert.flag, await flagPng(insert.flag));
  }));

  const letter = layout === "letter";
  const doc = new PDFDocument({
    size: letter ? "LETTER" : [P(480), P(672)],
    margin: 0,
    autoFirstPage: false,
    info: { Title: "Table inserts - Sean + Lexi", Author: "Sean + Lexi" },
  });
  doc.registerFont("semibold", semibold).registerFont("italic", italic);
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const pages = letter && inserts[0] ? [{ ...inserts[0], blank: true }, ...inserts] : inserts;
  for (const insert of pages) {
    doc.addPage();
    let ox = 0;
    let oy = 0;
    if (letter) {
      ox = (doc.page.width - P(480)) / 2;
      oy = (doc.page.height - P(672)) / 2;
      doc.save().lineWidth(1).strokeColor("#000")
        .rect(ox - 0.5, oy - 0.5, P(480) + 1, P(672) + 1).stroke().restore();
    }
    const x = (px: number) => ox + P(px);
    const y = (px: number) => oy + P(px);
    const textOptions = (spacing: number) =>
      ({ lineBreak: false, characterSpacing: P(spacing), baseline: "alphabetic" as const, features: ["lnum" as const] });

    // "TABLE" between two short rules.
    doc.font("semibold").fontSize(P(EYEBROW.size));
    const label = "TABLE";
    const labelWidth = P(EYEBROW.spacing) + doc.widthOfString(label, { characterSpacing: P(EYEBROW.spacing) });
    const groupWidth = 2 * P(EYEBROW.rule + EYEBROW.gap) + labelWidth;
    const left = ox + (P(CARD_W) - groupWidth) / 2;
    doc.save().fillColor(INK).fillOpacity(SOFT);
    doc.rect(left, y(EYEBROW.ruleY - 0.5), P(EYEBROW.rule), P(1)).fill();
    doc.rect(left + groupWidth - P(EYEBROW.rule), y(EYEBROW.ruleY - 0.5), P(EYEBROW.rule), P(1)).fill();
    doc.restore();
    doc.fillColor(INK).text(label, left + P(EYEBROW.rule + EYEBROW.gap + EYEBROW.spacing), y(EYEBROW.baseline),
      textOptions(EYEBROW.spacing));

    // The number.
    doc.font("italic").fontSize(P(NUMBER.size));
    const numberWidth = doc.widthOfString(insert.number, { characterSpacing: P(NUMBER.spacing), features: ["lnum"] });
    doc.text(insert.number, ox + (P(CARD_W) - numberWidth) / 2, y(NUMBER.baseline), textOptions(NUMBER.spacing));

    // The photo, matted with one fine rule; a gray box until there's a photo, white on the test page.
    doc.save().lineWidth(P(1)).strokeColor(INK).strokeOpacity(SOFT)
      .rect(x(PHOTO.x + 0.5), y(PHOTO.y + 0.5), P(PHOTO.size - 1), P(PHOTO.size - 1)).stroke().restore();
    const inner = P(PHOTO.size - 2 * PHOTO.inset);
    const photo = "blank" in insert ? null : insert.photo && photos.get(insert.photo.file);
    if (photo) {
      doc.image(photo, x(PHOTO.x + PHOTO.inset), y(PHOTO.y + PHOTO.inset), { width: inner, height: inner });
    } else if (!("blank" in insert)) {
      doc.save().fillColor("#d9d9d9").rect(x(PHOTO.x + PHOTO.inset), y(PHOTO.y + PHOTO.inset), inner, inner)
        .fill().restore();
    }

    // The city and its flag, shrunk to fit on one line.
    if (insert.city) {
      const flag = insert.flag ? flags.get(insert.flag) : null;
      let size = PLACE.size;
      const width = (s: number) => {
        doc.font("italic").fontSize(P(s));
        return doc.widthOfString(insert.city) + (flag ? P(PLACE.gap + s * PLACE.flagRatio) : 0);
      };
      while (width(size) > P(PLACE.maxWidth) && size > PLACE.minSize) size -= 1;
      const total = width(size);
      const start = ox + (P(CARD_W) - total) / 2;
      doc.fillColor(INK).text(insert.city, start, y(PLACE.bottom - 0.21 * size), textOptions(0));
      if (flag) {
        const flagSize = P(size * PLACE.flagRatio);
        doc.image(flag, start + total - flagSize, y(PLACE.bottom - 0.9 * size + 1), { width: flagSize, height: flagSize });
      }
    }
  }
  doc.end();
  return result;
}
