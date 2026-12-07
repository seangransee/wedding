import type { ProgramLink } from "@/lib/program";

/** The shared photo album, in a bar fixed to the bottom of the program from cocktail hour on. */
export function PhotosBar({ link }: { link: ProgramLink }) {
  return (
    <aside className="program-photos" aria-label="Shared photo album">
      <a className="program-photos-button" href={link.href} target="_blank" rel="noopener noreferrer">
        <svg className="program-photos-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1.4-2h5.6l1.4 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
          <circle cx="12" cy="12.75" r="3.4" />
        </svg>
        {link.label}
      </a>
      {link.note ? <p className="program-photos-note">{link.note}</p> : null}
    </aside>
  );
}
