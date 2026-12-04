/*
 * Welcome poster for the reception entrance (24 x 36 in, print only; not on the site).
 * Everything is vector (text as embedded font outlines, frame, QR modules) except
 * the hands photo. Run: npm run poster:welcome. Tweak POSTER below.
 *
 * Writes two print-ready PDFs next to this file:
 * - welcome-poster-24x36.pdf: exactly 24 x 36 in. Use it where the upload asks for
 *   the finished size (Staples' poster upload).
 * - welcome-poster-24x36-bleed.pdf: 24.25 x 36.25 in, with 1/8 in of green bleed on
 *   every side and its TrimBox at 24 x 36, for shops that ask for bleed.
 *
 * The PDFs are made for print: fonts embedded, no transparency (the photo's fades
 * are baked into its pixels, so no RIP has to flatten anything), and the photo
 * resampled to ~240 ppi at its printed size.
 */
import { createWriteStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

// All positions in inches from the poster's top-left trim corner; font sizes in pt.
const POSTER = {
  width: 24,
  height: 36,
  bleed: 0.125, // used by the -bleed PDF only

  colors: {
    green: "#163a2c",
    black: "#000000",
    pink: "#f9d8e3",
  },

  greenBorder: 0.72, // solid green band around the edge (trim size; bleed adds to it)
  pinkLine: { inset: 0.95, weight: 2.5 }, // inset to the line's center (in), weight (pt)

  fonts: {
    script: "public/fonts/GreatVibes-Regular.ttf",
    // Cormorant Garamond 600 italic, converted from src/fonts' WOFF2 (PDFKit can't embed WOFF2).
    italic: "print/welcome-poster/fonts/CormorantGaramond-SemiBoldItalic.ttf",
  },

  // Centered lines of text; `baseline` is where the letters sit.
  text: [
    { text: "Welcome", font: "script", size: 185, baseline: 4.35 },
    { text: "to the wedding of", font: "italic", size: 52, baseline: 5.55 },
    { text: "Sean & Lexi", font: "italic", size: 122, baseline: 7.2 },
    { text: "12 · 12 · 26", font: "italic", size: 60, baseline: 8.2 },
    { text: "Here’s to today, tomorrow,", font: "script", size: 104, baseline: 23.4 },
    { text: "and every wrinkle in between.", font: "script", size: 104, baseline: 25.1 },
    { text: "scan to view the program", font: "italic", size: 75, baseline: 32.65 },
    { text: "#SexiWedding", font: "italic", size: 58, baseline: 33.85 },
  ],

  photo: {
    file: "hands.jpg",
    // Fills the width inside the thin pink frame line, so the arms run off both sides there.
    cropTop: 0, // source pixels cut off the top (out-of-focus shoulders)
    top: 7.0, // where the (cropped) photo's top edge sits
    fadeTop: 4.0, // height of the fade from black at the photo's top edge
    fadeBottom: 1.85, // and at its bottom edge
    // Darken the out-of-focus shoulders above the hands, so the hands come out of black.
    // `outline` traces the top edge of the arms and hands as [x, y] fractions of the
    // photo's width and height (for a different photo, trace it again). Everything above
    // it turns black, easing back to the photo over `feather` and stopping `gap` above it.
    shade: {
      outline: [
        [0, 0.34], [0.1, 0.36], [0.2, 0.37], [0.3, 0.37], [0.35, 0.365], [0.4, 0.33],
        [0.45, 0.295], [0.5, 0.28], [0.55, 0.275], [0.6, 0.29], [0.65, 0.3], [0.7, 0.31],
        [0.75, 0.305], [0.8, 0.29], [0.85, 0.26], [0.9, 0.23], [0.95, 0.19], [1, 0.16],
      ],
      gap: 0.012,
      feather: 0.07,
    },
    ppi: 240, // resampling target at the printed size
  },

  qr: {
    url: "https://sexiwedding.com/program",
    top: 26.5,
    size: 5.0, // pink square, including its quiet zone
    margin: 2, // quiet zone, in modules
    errorCorrectionLevel: "M",
  },
};

const PT = 72;
const p = POSTER;
const inch = (value) => value * PT;

// The black panel inside the green border, in trim coordinates.
const panel = {
  x: inch(p.greenBorder),
  y: inch(p.greenBorder),
  w: inch(p.width - 2 * p.greenBorder),
  h: inch(p.height - 2 * p.greenBorder),
};

// Photo: crop, resample to print resolution, and fade top and bottom to pure black
// in the pixels themselves (the panel is pure black, so the seams disappear).
async function preparePhoto() {
  const source = sharp(path.join(here, p.photo.file));
  const meta = await source.metadata();
  const cropHeight = meta.height - p.photo.cropTop;
  const widthIn = p.width - 2 * p.pinkLine.inset;
  const width = Math.round(widthIn * p.photo.ppi);
  const height = Math.round((width * cropHeight) / meta.width);
  const { data, info } = await source
    .extract({ left: 0, top: p.photo.cropTop, width: meta.width, height: cropHeight })
    .resize(width, height, { kernel: "lanczos3" })
    .sharpen({ sigma: 0.5 })
    .removeAlpha()
    .toColorspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pxPerIn = info.width / widthIn;
  const topFade = p.photo.fadeTop * pxPerIn;
  const bottomFade = p.photo.fadeBottom * pxPerIn;
  // 0 at the photo's edge, easing up to 1: it stays dark for a while, then clears gently.
  const ease = (t) => {
    const clamped = Math.min(1, Math.max(0, t));
    const smooth = clamped * clamped * (3 - 2 * clamped);
    return smooth * smooth;
  };
  // The outline's height at each column, in pixels.
  const { outline, gap, feather } = p.photo.shade;
  const outlineY = new Float32Array(info.width);
  for (let x = 0; x < info.width; x++) {
    const fx = x / (info.width - 1);
    let k = 0;
    while (k < outline.length - 2 && outline[k + 1][0] < fx) k++;
    const [[x0, y0], [x1, y1]] = [outline[k], outline[k + 1]];
    outlineY[x] = (y0 + ((fx - x0) / (x1 - x0)) * (y1 - y0) - gap) * info.height;
  }
  const featherPx = feather * info.height;
  for (let y = 0; y < info.height; y++) {
    const fade = ease(y / topFade) * ease((info.height - 1 - y) / bottomFade);
    for (let x = 0; x < info.width; x++) {
      // 0 well above the outline, easing to 1 at `gap` above it.
      const shade = y >= outlineY[x] ? 1 : ease(1 - (outlineY[x] - y) / featherPx);
      const factor = fade * shade;
      if (factor === 1) continue;
      const i = (y * info.width + x) * info.channels;
      for (let c = 0; c < info.channels; c++) data[i + c] = Math.round(data[i + c] * factor);
    }
  }
  const jpeg = await sharp(data, { raw: info })
    .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
    .toBuffer();
  return { jpeg, aspect: info.height / info.width };
}

function drawPoster(doc, photo) {
  // Photo, full panel width.
  doc.save();
  // Cut off at the pink line's center; the line, drawn next, covers the edge.
  const frameX = inch(p.pinkLine.inset);
  const frameW = inch(p.width - 2 * p.pinkLine.inset);
  doc.rect(frameX, frameX, frameW, inch(p.height - 2 * p.pinkLine.inset)).clip();
  doc.image(photo.jpeg, frameX, inch(p.photo.top), { width: frameW });
  doc.restore();

  // Thin pink frame line, over the photo like the mockup.
  const lineInset = inch(p.pinkLine.inset);
  doc
    .rect(lineInset, lineInset, inch(p.width) - 2 * lineInset, inch(p.height) - 2 * lineInset)
    .lineWidth(p.pinkLine.weight)
    .stroke(p.colors.pink);

  // Text.
  doc.fillColor(p.colors.pink);
  for (const line of p.text) {
    doc.font(line.font).fontSize(line.size);
    const width = doc.widthOfString(line.text);
    doc.text(line.text, (inch(p.width) - width) / 2, inch(line.baseline), {
      lineBreak: false,
      baseline: "alphabetic",
    });
  }

  // QR code: pink square with black modules, drawn as rectangles (one per horizontal run).
  const qr = QRCode.create(p.qr.url, { errorCorrectionLevel: p.qr.errorCorrectionLevel });
  const count = qr.modules.size;
  const qrSize = inch(p.qr.size);
  const qrX = (inch(p.width) - qrSize) / 2;
  const qrY = inch(p.qr.top);
  const cell = qrSize / (count + 2 * p.qr.margin);
  doc.rect(qrX, qrY, qrSize, qrSize).fill(p.colors.pink);
  for (let row = 0; row < count; row++) {
    let col = 0;
    while (col < count) {
      if (!qr.modules.get(row, col)) {
        col++;
        continue;
      }
      const start = col;
      while (col < count && qr.modules.get(row, col)) col++;
      doc.rect(
        qrX + (p.qr.margin + start) * cell,
        qrY + (p.qr.margin + row) * cell,
        (col - start) * cell,
        cell,
      );
    }
  }
  doc.fill(p.colors.black);
}

function writePdf(file, bleed, photo) {
  const pageW = inch(p.width + 2 * bleed);
  const pageH = inch(p.height + 2 * bleed);
  const doc = new PDFDocument({
    autoFirstPage: false,
    info: { Title: "Welcome — Sean & Lexi — 12.12.26", Author: "Sean & Lexi" },
  });
  doc.addPage({ size: [pageW, pageH], margin: 0 });
  for (const [name, font] of Object.entries(p.fonts)) doc.registerFont(name, path.join(root, font));
  if (bleed > 0) {
    // PDF boxes are bottom-up; the trim box is the finished poster in the middle.
    const b = inch(bleed);
    doc.page.dictionary.data.TrimBox = [b, b, pageW - b, pageH - b];
    doc.page.dictionary.data.BleedBox = [0, 0, pageW, pageH];
  }

  // Green edge (including any bleed), black panel, then the poster in trim coordinates.
  doc.rect(0, 0, pageW, pageH).fill(p.colors.green);
  doc.translate(inch(bleed), inch(bleed));
  doc.rect(panel.x, panel.y, panel.w, panel.h).fill(p.colors.black);
  drawPoster(doc, photo);

  const output = path.join(here, file);
  return new Promise((resolve, reject) => {
    const stream = createWriteStream(output);
    stream.on("finish", () => resolve(path.relative(root, output)));
    stream.on("error", reject);
    doc.pipe(stream);
    doc.end();
  });
}

const photo = await preparePhoto();
for (const [file, bleed] of [
  [`welcome-poster-${p.width}x${p.height}.pdf`, 0],
  [`welcome-poster-${p.width}x${p.height}-bleed.pdf`, p.bleed],
]) {
  const written = await writePdf(file, bleed, photo);
  console.log(`Wrote ${written}${bleed ? ` (${bleed} in bleed)` : ""}`);
}
console.log(`QR → ${p.qr.url}`);
