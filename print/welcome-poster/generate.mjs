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
    italic: "public/fonts/CormorantGaramond-Italic.ttf",
  },

  // Centered lines of text; `baseline` is where the letters sit.
  text: [
    { text: "Welcome", font: "script", size: 185, baseline: 4.35 },
    { text: "to the wedding of", font: "italic", size: 58, baseline: 5.6 },
    { text: "Sean & Lexi  ·  12.12.26", font: "italic", size: 58, baseline: 6.6 },
    { text: "Here’s to today, tomorrow,", font: "script", size: 104, baseline: 23.8 },
    { text: "and every wrinkle in between.", font: "script", size: 104, baseline: 25.5 },
    { text: "scan to view the program", font: "italic", size: 75, baseline: 32.35 },
    { text: "#SexiWedding", font: "italic", size: 58, baseline: 33.65 },
  ],

  photo: {
    file: "hands.jpg",
    // Spans the black panel inside the green border, so the arms run off both sides.
    cropTop: 0, // source pixels cut off the top (out-of-focus shoulders)
    top: 7.6, // where the (cropped) photo's top edge sits
    fadeTop: 4.0, // height of the fade from black at the photo's top edge
    fadeBottom: 1.85, // and at its bottom edge
    ppi: 240, // resampling target at the printed size
  },

  qr: {
    url: "https://sexiwedding.com/program",
    top: 27.0,
    size: 4.2, // pink square, including its quiet zone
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
  const widthIn = p.width - 2 * p.greenBorder;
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
  for (let y = 0; y < info.height; y++) {
    const factor = ease(y / topFade) * ease((info.height - 1 - y) / bottomFade);
    if (factor === 1) continue;
    const start = y * info.width * info.channels;
    const end = start + info.width * info.channels;
    for (let i = start; i < end; i++) data[i] = Math.round(data[i] * factor);
  }
  const jpeg = await sharp(data, { raw: info })
    .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
    .toBuffer();
  return { jpeg, aspect: info.height / info.width };
}

function drawPoster(doc, photo) {
  // Photo, full panel width.
  doc.save();
  doc.rect(panel.x, panel.y, panel.w, panel.h).clip();
  doc.image(photo.jpeg, panel.x, inch(p.photo.top), { width: panel.w });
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
