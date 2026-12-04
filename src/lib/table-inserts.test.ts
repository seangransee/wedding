import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import {
  buildTableInserts,
  clampTableInsertCrop,
  compareTableNumbers,
  defaultTableInsertCrop,
  tableInsertCropPixels,
  tableInsertCropStyle,
  flagEmoji,
  TABLE_INSERT_PLACES,
  twemojiFlagUrl,
} from "./table-inserts.ts";

const label = (tableId: string | null, kind: "name" | "number", value: string, createdAt = 0) =>
  ({ tableId, kind, value, createdAt });

test("table numbers sort numerically, then words", () => {
  assert.deepEqual(["Sexi", "10", "2", "51", "1"].sort(compareTableNumbers), ["1", "2", "10", "51", "Sexi"]);
});

test("inserts come from each table's number and name labels", () => {
  const inserts = buildTableInserts(
    [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }],
    [
      label("a", "number", "10"),
      label("a", "name", "Tokyo, Japan"),
      label("b", "number", "2"),
      label("b", "name", "Somewhere New"),
      label("c", "name", "Paris, France"), // no number: no card
      label("d", "number", "Sexi"),
      label("d", "number", "99", 5), // a newer duplicate number is ignored
      label(null, "number", "3"), // in the list, not on a table
    ],
    { "tokyo.jpg": { x: 0.2, y: 0, size: 1 } },
  );
  assert.deepEqual(inserts, [
    { number: "2", city: "Somewhere New", flag: null, photo: null },
    {
      number: "10",
      city: "Tokyo, Japan",
      flag: "JP",
      photo: { file: "tokyo.jpg", src: "/table-inserts/tokyo.jpg", width: 1800, height: 1350, crop: { x: 0.2, y: 0, size: 1 } },
    },
    { number: "Sexi", city: "", flag: null, photo: null },
  ]);
  const [centered] = buildTableInserts([{ id: "c" }], [label("c", "number", "4"), label("c", "name", "Paris, France")]);
  assert.deepEqual(centered.photo?.crop, { x: 0.125, y: 0, size: 1 });
});

test("crops stay square and inside the photo", () => {
  assert.deepEqual(defaultTableInsertCrop(1350, 1800), { x: 0, y: 0.125, size: 1 });
  assert.deepEqual(clampTableInsertCrop({ x: 0.9, y: -1, size: 5 }, 1800, 1350), { x: 0.25, y: 0, size: 1 });
  assert.deepEqual(clampTableInsertCrop({ x: 0.5, y: 0.5, size: 0.01 }, 1800, 1350), { x: 0.5, y: 0.5, size: 0.2 });
  assert.deepEqual(tableInsertCropPixels({ x: 0.25, y: 0, size: 1 }, 1800, 1350), { left: 450, top: 0, side: 1350 });
  assert.deepEqual(tableInsertCropPixels({ x: 0.04, y: 0.3, size: 0.8319 }, 1350, 1800), { left: 54, top: 540, side: 1123 });
  assert.deepEqual(tableInsertCropStyle({ x: 0.125, y: 0, size: 1 }, 1800, 1350), {
    width: "133.3333%", height: "100.0000%", left: "-16.6667%", top: "0.0000%",
  });
});

test("flags", () => {
  assert.equal(flagEmoji("de"), "🇩🇪");
  assert.equal(twemojiFlagUrl("HK"), "https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/1f1ed-1f1f0.png");
});

test("every place's photo is in public/table-inserts at its listed size", async () => {
  for (const { photo, width, height } of Object.values(TABLE_INSERT_PLACES)) {
    const file = path.join(process.cwd(), "public/table-inserts", photo);
    assert.ok(existsSync(file), photo);
    const metadata = await sharp(file).metadata();
    assert.deepEqual([metadata.width, metadata.height], [width, height], photo);
    assert.equal(metadata.exif, undefined, `${photo} keeps no EXIF (no GPS tags on the public site)`);
  }
});
