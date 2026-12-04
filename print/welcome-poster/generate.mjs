/*
 * Welcome poster for the reception entrance (18 x 24 in, print only; not on the site).
 * Everything is vector (text as embedded font outlines, borders, QR modules)
 * except the hands photo. Run: npm run poster:welcome
 * Writes welcome-poster.pdf next to this file. Tweak POSTER below.
 */
import { createWriteStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

// All positions in inches from the poster's top-left trim corner; font sizes in pt.
const POSTER = {
  width: 18,
  height: 24,
  bleed: 0, // set to 0.125 if the print shop wants bleed: the green border extends into it.

  colors: {
    green: "#163a2c",
    black: "#000000",
    pink: "#f9d8e3",
  },

  greenBorder: 0.54, // solid green band around the edge
  pinkLine: { inset: 0.715, weight: 2 }, // inset to the line's center (in), weight (pt)

  fonts: {
    script: "public/fonts/GreatVibes-Regular.ttf",
    italic: "public/fonts/CormorantGaramond-Italic.ttf",
  },

  // Centered lines of text; `baseline` is where the letters sit.
  text: [
    { text: "Welcome", font: "script", size: 140, baseline: 3.0 },
    { text: "to the wedding of", font: "italic", size: 44, baseline: 3.86 },
    { text: "Sean & Lexi  ·  12.12.26", font: "italic", size: 43, baseline: 4.6 },
    { text: "Here’s to today, tomorrow,", font: "script", size: 78, baseline: 15.84 },
    { text: "and every wrinkle in between.", font: "script", size: 78, baseline: 17.1 },
    { text: "scan to view the program", font: "italic", size: 56, baseline: 21.66 },
    { text: "#SexiWedding", font: "italic", size: 44, baseline: 22.5 },
  ],

  photo: {
    file: "hands.jpg",
    // Spans the black panel inside the green border, so the arms run off both sides.
    top: 3.72,
    fadeTop: 3.2, // height of the fade from black at the photo's top edge
    fadeBottom: 1.4, // and at its bottom edge
  },

  qr: {
    url: "https://sexiwedding.com/program",
    top: 18.2,
    size: 2.8, // pink square, including its quiet zone
    margin: 2, // quiet zone, in modules
    errorCorrectionLevel: "M",
  },
};

const PT = 72;
const p = POSTER;
const pageW = (p.width + 2 * p.bleed) * PT;
const pageH = (p.height + 2 * p.bleed) * PT;
const inch = (value) => value * PT;

const doc = new PDFDocument({
  autoFirstPage: false,
  info: { Title: "Welcome — Sean & Lexi — 12.12.26", Author: "Sean & Lexi" },
});
doc.addPage({ size: [pageW, pageH], margin: 0 });
for (const [name, file] of Object.entries(p.fonts)) doc.registerFont(name, path.join(root, file));

// Green edge (into the bleed), black panel.
doc.rect(0, 0, pageW, pageH).fill(p.colors.green);
doc.translate(inch(p.bleed), inch(p.bleed));
const panel = {
  x: inch(p.greenBorder),
  y: inch(p.greenBorder),
  w: inch(p.width - 2 * p.greenBorder),
  h: inch(p.height - 2 * p.greenBorder),
};
doc.rect(panel.x, panel.y, panel.w, panel.h).fill(p.colors.black);

// Photo, full panel width, faded into the black at top and bottom.
const photoPath = path.join(here, p.photo.file);
const image = doc.openImage(photoPath);
const photo = { x: panel.x, y: inch(p.photo.top), w: panel.w };
photo.h = (photo.w * image.height) / image.width;
doc.save();
doc.rect(panel.x, panel.y, panel.w, panel.h).clip();
doc.image(image, photo.x, photo.y, { width: photo.w });
doc.restore();

function fade(edge, y1) {
  // Opaque black at the photo's edge, easing to clear at y1: it stays dark for a while,
  // then clears gently, so there is no visible edge. The overlay starts a little past the
  // photo's edge so no sliver of it shows.
  const overlap = Math.sign(edge - y1) * 4;
  const y0 = edge + overlap;
  const gradient = doc.linearGradient(0, y0, 0, y1);
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const smooth = t * t * (3 - 2 * t);
    gradient.stop(t, p.colors.black, 1 - smooth * smooth);
  }
  doc.rect(photo.x, Math.min(y0, y1), photo.w, Math.abs(y1 - y0)).fill(gradient);
}
fade(photo.y, photo.y + inch(p.photo.fadeTop));
fade(photo.y + photo.h, photo.y + photo.h - inch(p.photo.fadeBottom));

// Thin pink frame line, drawn over the photo like the mockup.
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

const output = path.join(here, "welcome-poster.pdf");
doc.pipe(createWriteStream(output));
doc.end();
console.log(`Wrote ${path.relative(root, output)} (${p.width} x ${p.height} in, QR → ${p.qr.url})`);
