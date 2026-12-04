"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  clampTableInsertCrop,
  defaultTableInsertCrop,
  flagEmoji,
  tableInsertCropStyle,
  type TableInsert,
  type TableInsertCrop,
  type TableInsertPhoto,
} from "@/lib/table-inserts";
import { Sheet } from "../seating/seating-sheet";
import { saveTableInsertCropAction } from "./actions";

const BUTTON_SHAPE =
  "inline-flex h-9 items-center justify-center border px-3 text-xs font-semibold uppercase tracking-[0.08em] transition";
const BUTTON = `${BUTTON_SHAPE} border-[#df7fa3] bg-[#fff8fb] text-[#7a1239] hover:border-[#be185d] hover:bg-[#fff1f7]`;
const PRIMARY_BUTTON = `${BUTTON_SHAPE} border-[#be185d] bg-[#be185d] text-white hover:bg-[#9d174d] disabled:opacity-60`;

export function TableInsertsClient({
  inserts: initialInserts,
  versionId,
  versions,
}: {
  inserts: TableInsert[];
  versionId: string;
  versions: { id: string; name: string }[];
}) {
  const [inserts, setInserts] = useState(initialInserts);
  const [editing, setEditing] = useState<TableInsert | null>(null);
  const pdf = (format: "5x7" | "letter") => `/admin/table-inserts/pdf?format=${format}&v=${versionId}`;

  function cropSaved(file: string, crop: TableInsertCrop) {
    setInserts((current) => current.map((insert) =>
      insert.photo?.file === file ? { ...insert, photo: { ...insert.photo, crop } } : insert));
  }

  return (
    <main className="table-inserts-page min-h-screen bg-[#f6f2ea] px-4 pb-16 pt-6 text-[#4a1027] sm:px-8">
      <header className="mx-auto flex max-w-6xl flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin" className={BUTTON}>← Admin</Link>
          <Link href={`/admin/seating?v=${versionId}`} className={BUTTON}>Seating chart</Link>
        </div>
        <div>
          <h1 className="text-4xl font-semibold text-[#8f2448]">Table numbers</h1>
          <p className="mt-1 max-w-2xl text-sm text-[#4a1027]/75">
            5 × 7 in cards for the tables, from each table&apos;s number and name in the seating chart. Tap a photo to
            re-crop it. Cities get their photo and flag from <code>src/lib/table-inserts.ts</code>; a table without
            one gets a gray box.
          </p>
        </div>
        {versions.length > 1 ? (
          <nav className="flex flex-wrap gap-1.5" aria-label="Seating chart version">
            {versions.map((version) => (
              <Link
                key={version.id}
                href={`/admin/table-inserts?v=${version.id}`}
                aria-current={version.id === versionId ? "page" : undefined}
                className={`rounded-full border px-3 py-1 text-sm font-semibold transition ${
                  version.id === versionId
                    ? "border-[#be185d] bg-[#be185d] text-white"
                    : "border-[#df7fa3] bg-white text-[#7a1239] hover:bg-[#fff1f7]"
                }`}
              >
                {version.name}
              </Link>
            ))}
          </nav>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <a href={pdf("5x7")} className={PRIMARY_BUTTON} download>
            Download 5 × 7 PDF
          </a>
          <a href={pdf("letter")} className={BUTTON} download>
            Download 8.5 × 11 PDF
          </a>
        </div>
        <p className="-mt-2 text-xs text-[#4a1027]/60">
          The 8.5 × 11 PDF centers each card with a black cut line just outside it, and starts with a test page (table{" "}
          {inserts[0]?.number ?? "1"} without its photo).
        </p>
      </header>

      {inserts.length === 0 ? (
        <p className="mx-auto mt-10 max-w-6xl text-[#4a1027]/75">
          No table in this version has a number yet. Add numbers in the seating chart.
        </p>
      ) : (
        <ul className="table-insert-grid mx-auto mt-8 max-w-6xl">
          {inserts.map((insert) => (
            <li key={insert.number}>
              <TableInsertCard insert={insert} onEditPhoto={() => setEditing(insert)} />
            </li>
          ))}
        </ul>
      )}

      {editing?.photo ? (
        <CropEditor
          key={editing.photo.file}
          city={editing.city}
          photo={inserts.find((insert) => insert.photo?.file === editing.photo?.file)?.photo ?? editing.photo}
          onClose={() => setEditing(null)}
          onSaved={(crop) => {
            cropSaved(editing.photo!.file, crop);
            setEditing(null);
          }}
        />
      ) : null}
    </main>
  );
}

function CroppedPhoto({ photo, crop, alt }: { photo: TableInsertPhoto; crop: TableInsertCrop; alt: string }) {
  return (
    <span className="table-insert-crop">
      {/* eslint-disable-next-line @next/next/no-img-element -- static print photos, positioned by their crop */}
      <img src={photo.src} alt={alt} draggable={false} style={tableInsertCropStyle(crop, photo.width, photo.height)} />
    </span>
  );
}

/** One 5 x 7 in card, drawn at print size and scaled down by CSS. table-insert-pdf.ts draws the same card. */
function TableInsertCard({ insert, onEditPhoto }: { insert: TableInsert; onEditPhoto: () => void }) {
  const placeRef = useRef<HTMLParagraphElement>(null);

  // Long place names shrink (down to 18px) to stay on one line, like the PDF.
  useLayoutEffect(() => {
    const place = placeRef.current;
    if (!place) return;
    const fit = () => {
      let size = 30;
      place.style.fontSize = `${size}px`;
      const room = place.parentElement!.clientWidth * (432 / 480);
      while (place.scrollWidth > room && size > 18) place.style.fontSize = `${--size}px`;
    };
    fit();
    let live = true;
    document.fonts.ready.then(() => live && fit());
    return () => { live = false; };
  }, [insert.city]);

  return (
    <div className="table-insert-frame">
      <article className="table-insert-card" aria-label={`Table ${insert.number}`}>
        <header>
          <p className="table-insert-eyebrow">Table</p>
          <p className="table-insert-number">{insert.number}</p>
        </header>
        {insert.photo ? (
          <button type="button" className="table-insert-photo" onClick={onEditPhoto} aria-label={`Re-crop the ${insert.city} photo`}>
            <CroppedPhoto photo={insert.photo} crop={insert.photo.crop} alt={`Sean and Lexi in ${insert.city}`} />
            <span className="table-insert-recrop" aria-hidden="true">Re-crop</span>
          </button>
        ) : (
          <div className="table-insert-photo">
            <span className="table-insert-slot" />
          </div>
        )}
        <p ref={placeRef} className="table-insert-place" style={insert.city ? undefined : { visibility: "hidden" }}>
          <span>{insert.city || " "}</span>
          {insert.flag ? <span className="table-insert-flag">{flagEmoji(insert.flag)}</span> : null}
        </p>
      </article>
    </div>
  );
}

function CropEditor({
  city,
  onClose,
  onSaved,
  photo,
}: {
  city: string;
  onClose: () => void;
  onSaved: (crop: TableInsertCrop) => void;
  photo: TableInsertPhoto;
}) {
  const { width, height } = photo;
  const [crop, setCrop] = useState(photo.crop);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; crop: TableInsertCrop } | null>(null);
  const min = Math.min(width, height);
  const update = (next: TableInsertCrop) => setCrop(clampTableInsertCrop(next, width, height));

  // Zooming keeps the crop's center where it is.
  function zoomTo(size: number) {
    setCrop((current) => {
      const cx = current.x + (current.size * min) / width / 2;
      const cy = current.y + (current.size * min) / height / 2;
      return clampTableInsertCrop(
        { x: cx - (size * min) / width / 2, y: cy - (size * min) / height / 2, size },
        width,
        height,
      );
    });
  }

  function pointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, crop };
  }
  function pointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = drag.current;
    const stage = stageRef.current;
    if (!start || start.id !== event.pointerId || !stage) return;
    const rect = stage.getBoundingClientRect();
    update({
      ...start.crop,
      x: start.crop.x + (event.clientX - start.x) / rect.width,
      y: start.crop.y + (event.clientY - start.y) / rect.height,
    });
  }
  function pointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const result = await saveTableInsertCropAction(photo.file, crop);
      if (result.ok) onSaved(result.crop);
      else setError(result.error);
    } catch {
      setError("Couldn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  const side = crop.size * min;
  return (
    <Sheet title={`Re-crop ${city}`} description="Drag the square to move it. Use the slider to zoom." onClose={onClose}>
      <div className="flex flex-col items-center gap-4">
        <div
          ref={stageRef}
          className="table-insert-crop-stage"
          style={{ aspectRatio: `${width} / ${height}`, width: `min(100%, calc(52dvh * ${width / height}))` }}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static print photo */}
          <img src={photo.src} alt="" draggable={false} />
          <div
            className="table-insert-crop-box"
            style={{
              left: `${crop.x * 100}%`,
              top: `${crop.y * 100}%`,
              width: `${(side / width) * 100}%`,
              height: `${(side / height) * 100}%`,
            }}
          />
        </div>
        <label className="flex w-full max-w-sm items-center gap-3 text-sm font-semibold text-[#7a1239]">
          Zoom
          <input
            type="range"
            min={1}
            max={5}
            step={0.01}
            value={1 / crop.size}
            onChange={(event) => zoomTo(1 / Number(event.target.value))}
            className="flex-1 accent-[#be185d]"
          />
        </label>
        <div className="flex w-full flex-wrap items-center justify-center gap-4">
          <div className="table-insert-crop-preview" aria-label="Preview">
            <CroppedPhoto photo={photo} crop={crop} alt="" />
          </div>
          <div className="flex flex-col gap-2">
            <button type="button" className={BUTTON} onClick={() => setCrop(defaultTableInsertCrop(width, height))}>
              Center
            </button>
            <button type="button" className={BUTTON} onClick={() => setCrop(photo.crop)}>
              Undo changes
            </button>
          </div>
        </div>
        {error ? <p className="text-sm font-semibold text-[#b91c1c]" role="alert">{error}</p> : null}
        <div className="flex w-full gap-2">
          <button type="button" className={`${BUTTON} flex-1`} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={`${PRIMARY_BUTTON} flex-1`}
            onClick={save}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save crop"}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
