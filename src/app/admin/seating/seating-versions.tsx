"use client";

import clsx from "clsx";
import { CopyPlus, Layers, Loader2, Pencil, Star, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SEATING_VERSION_NAME_MAX, type SeatingVersion } from "@/lib/seating";
import { Sheet } from "./seating-sheet";

/**
 * Tabs for the saved floor plan versions. Tapping the active tab (or its
 * pencil) opens its rename/delete sheet; "New version" copies the version on
 * screen. Switching waits until every change has saved (`locked`). A star marks
 * the canonical version, the one exports and the table number cards use.
 */
export function SeatingVersionTabs({
  activeId,
  busy,
  locked,
  onDuplicate,
  onEdit,
  onSelect,
  versions,
}: {
  activeId: string;
  /** A version switch or copy is in flight. */
  busy: boolean;
  /** Changes are still saving (or failed), so switching would drop them. */
  locked: boolean;
  onDuplicate: () => void;
  onEdit: () => void;
  onSelect: (versionId: string) => void;
  versions: readonly SeatingVersion[];
}) {
  const activeRef = useRef<HTMLButtonElement>(null);
  const disabled = busy || locked;
  const waitTitle = locked ? "Wait for your changes to save first" : undefined;

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeId]);

  return (
    <div className="flex items-end gap-2 px-3">
      <div
        className="seating-version-tabs -mb-px flex min-w-0 flex-1 items-end gap-1 overflow-x-auto"
        role="tablist"
        aria-label="Floor plan versions"
      >
        {versions.map((version) => {
          const active = version.id === activeId;
          const use = version.canonical ? " (canonical: used for exports and table numbers)" : "";

          return (
            <button
              key={version.id}
              ref={active ? activeRef : undefined}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={!active && disabled}
              className={clsx(
                "group inline-flex h-10 max-w-[14rem] shrink-0 items-center gap-1.5 rounded-t-xl border border-b-0 px-3 text-sm font-semibold transition",
                active
                  ? "border-[#df7fa3] bg-[#fff8fb] text-[#7a1239]"
                  : "border-transparent text-[#8f2448] hover:bg-[#fde3ee] disabled:cursor-wait disabled:opacity-60 disabled:hover:bg-transparent",
              )}
              onClick={() => (active ? onEdit() : onSelect(version.id))}
              title={active ? `Rename or delete ${version.name}${use}` : (waitTitle ?? `Show ${version.name}${use}`)}
            >
              {version.canonical ? (
                <Star size={13} aria-label="Canonical" className="shrink-0 fill-[#be185d] text-[#be185d]" />
              ) : null}
              <span className="truncate">{version.name}</span>
              {active ? (
                <Pencil size={13} aria-hidden="true" className="shrink-0 opacity-60 group-hover:opacity-100" />
              ) : null}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        disabled={disabled}
        className="mb-1.5 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#7a1239] bg-[#fff8fb] px-3 text-xs font-bold uppercase tracking-[0.1em] text-[#7a1239] transition hover:bg-[#ffe0ec] disabled:cursor-wait disabled:opacity-60"
        onClick={onDuplicate}
        aria-label="New version: copy the version on screen"
        title={waitTitle ?? "New version: a copy of the version on screen"}
      >
        {busy ? (
          <Loader2 size={14} aria-hidden="true" className="animate-spin" />
        ) : (
          <CopyPlus size={14} aria-hidden="true" />
        )}
        <span className="hidden sm:inline">New version</span>
        <span className="sm:hidden">New</span>
      </button>
    </div>
  );
}

export function VersionDialog({
  onClose,
  onDelete,
  onMakeCanonical,
  onRename,
  version,
  versionCount,
}: {
  onClose: () => void;
  onDelete: () => void;
  onMakeCanonical: () => void;
  onRename: (name: string) => void;
  version: SeatingVersion;
  versionCount: number;
}) {
  const [name, setName] = useState(version.name);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const savedNameRef = useRef(version.name);

  function commitName() {
    const next = name.replace(/\s+/g, " ").trim();

    if (next && next !== savedNameRef.current) {
      savedNameRef.current = next;
      onRename(next);
    }
  }

  function close() {
    commitName();
    onClose();
  }

  return (
    <Sheet
      description={
        <span>
          Each version has its own tables, labels, areas and seating. Guests and RSVPs are shared.

        </span>
      }
      onClose={close}
      title={
        <span className="flex items-center gap-2">
          <Layers aria-hidden="true" className="shrink-0 text-[#a04670]" size={20} />
          <span className="truncate">{name.trim() || version.name}</span>
        </span>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <label className="grid gap-1 text-xs font-bold uppercase tracking-[0.12em] text-[#8f5070]">
          Version name
          <input
            className="h-12 w-full min-w-0 rounded-xl border border-[#df7fa3] bg-white px-3 text-lg normal-case tracking-normal text-[#4a1027] outline-none transition placeholder:text-[#d3a6bb] focus:border-[#be185d] focus:ring-2 focus:ring-[#be185d]/20"
            enterKeyHint="done"
            maxLength={SEATING_VERSION_NAME_MAX}
            onBlur={commitName}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Plan B"
            value={name}
          />
        </label>
        <button type="submit" className="sr-only">
          Save and close
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-[#f3cddb] bg-white/70 px-4 py-3">
        <Star
          size={18}
          aria-hidden="true"
          className={clsx("shrink-0", version.canonical ? "fill-[#be185d] text-[#be185d]" : "text-[#d3a6bb]")}
        />
        <p className="min-w-0 flex-1 text-sm text-[#4a1027]">
          {version.canonical
            ? "Canonical version: the attendee export, the table numbers page and this page's default tab use it."
            : "Not canonical. The attendee export, the table numbers page and this page's default tab use the starred version."}
        </p>
        {version.canonical ? null : (
          <button
            type="button"
            className="min-h-10 rounded-full border border-[#be185d] bg-white px-4 text-sm font-semibold text-[#9f1d52] transition hover:bg-[#fff1f7]"
            onClick={onMakeCanonical}
          >
            Make canonical
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#f3cddb] pt-4">
        {versionCount < 2 ? (
          <p className="text-sm text-[#8f5070]">This is the only version, so it can&apos;t be deleted.</p>
        ) : version.canonical ? (
          <p className="text-sm text-[#8f5070]">
            The canonical version can&apos;t be deleted. Make another version canonical first.
          </p>
        ) : confirmingDelete ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[#991b1b]">
              Delete {version.name} and its whole floor plan? This can&apos;t be undone.
            </span>
            <button
              type="button"
              className="min-h-10 rounded-full bg-[#b91c1c] px-4 text-sm font-bold text-white transition hover:bg-[#991b1b]"
              onClick={onDelete}
            >
              Delete
            </button>
            <button
              type="button"
              className="min-h-10 rounded-full border border-[#efb5c9] bg-white px-4 text-sm font-semibold text-[#7a1239]"
              onClick={() => setConfirmingDelete(false)}
            >
              Keep
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#fca5a5] bg-white px-4 text-sm font-semibold text-[#b91c1c] transition hover:bg-[#fef2f2]"
            onClick={() => setConfirmingDelete(true)}
          >
            <Trash2 size={15} aria-hidden="true" />
            Delete version
          </button>
        )}
        <button
          type="button"
          className="min-h-10 rounded-full bg-[#9f1d52] px-5 text-sm font-bold text-white transition hover:bg-[#bd2867]"
          onClick={close}
        >
          Done
        </button>
      </div>
    </Sheet>
  );
}
