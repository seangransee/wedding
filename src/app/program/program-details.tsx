import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { ProgramDetail, ProgramListItem } from "@/lib/program";

type ListDetail = Extract<ProgramDetail, { type: "list" }>;

/**
 * `*italic*` spans, `[label](/path)` links (also inside italics), and `{xi}` (a small pink 囍 used like a footnote
 * asterisk) in a details line.
 */
function inline(text: string): ReactNode {
  const parts = text.split(/(\*[^*]+\*|\[[^\]]+\]\([^)\s]+\)|\s*\{xi\}\s*)/);
  return parts.map((part, index) => {
    if (/^\s*\{xi\}\s*$/.test(part)) {
      // Spacing comes from CSS: a gap before it after a name, or after it when it opens a paragraph.
      const leading = index === 0 || (index === 1 && parts[0] === "");
      return (
        <sup key={index} className={leading ? "program-xi program-xi-leading" : "program-xi"} aria-hidden="true">
          囍
        </sup>
      );
    }
    if (/^\*[^*]+\*$/.test(part)) return <em key={index}>{inline(part.slice(1, -1))}</em>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      return (
        <a key={index} className="program-inline-link" href={link[2]}>
          {link[1]}
        </a>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

/** A small, quiet paw print (for Nala). */
export function PawPrint() {
  return (
    <svg className="program-paw" viewBox="0 0 24 24" aria-label="paw print" role="img">
      <ellipse cx="6.2" cy="10.2" rx="2.1" ry="2.6" transform="rotate(-18 6.2 10.2)" />
      <ellipse cx="10" cy="6.1" rx="2.1" ry="2.7" transform="rotate(-6 10 6.1)" />
      <ellipse cx="14.6" cy="6.2" rx="2.1" ry="2.7" transform="rotate(8 14.6 6.2)" />
      <ellipse cx="18.2" cy="10.4" rx="2.1" ry="2.6" transform="rotate(20 18.2 10.4)" />
      <path d="M12.2 11.2c-2.6 0-5.6 3.6-5.6 6.1 0 1.8 1.4 2.7 3 2.7 1.1 0 1.7-.6 2.6-.6s1.6.6 2.7.6c1.6 0 3-.9 3-2.7 0-2.5-3.1-6.1-5.7-6.1z" />
    </svg>
  );
}

function Names({ item }: { item: ProgramListItem }) {
  return (
    <>
      {item.names.map((name, index) => (
        <span key={name} className="program-list-name">
          {inline(name)}
          {item.paw && index === item.names.length - 1 ? <PawPrint /> : null}
          {item.vegetarian && index === item.names.length - 1 ? (
            <abbr className="program-veg" title="Vegetarian" aria-label="vegetarian">
              V
            </abbr>
          ) : null}
        </span>
      ))}
    </>
  );
}

function NamesList({ detail }: { detail: ListDetail }) {
  return (
    <ul className="program-names-list">
      {detail.items.map((item) => (
        <li key={item.names.join()} className="program-names-item">
          <Names item={item} />
          {item.note ? <span className="program-list-note">{inline(item.note)}</span> : null}
        </li>
      ))}
    </ul>
  );
}

const isCaptioned = (detail: ProgramDetail | undefined) =>
  detail?.type === "list" && detail.style === "names" && Boolean(detail.caption);

export function ProgramDetails({ details }: { details: ProgramDetail[] }) {
  return details.map((detail, index) => {
    // Captioned lists in a row sit side by side; the first one renders them all.
    if (isCaptioned(detail)) {
      if (isCaptioned(details[index - 1])) return null;
      let end = index;
      while (isCaptioned(details[end + 1])) end += 1;
      const columns = details.slice(index, end + 1) as ListDetail[];
      return (
        <div key={index} className="program-columns" style={{ "--program-columns": columns.length } as CSSProperties}>
          {columns.map((column) => (
            <section key={column.caption} className="program-column" aria-label={column.caption}>
              <h5 className="program-column-caption">{column.caption}</h5>
              <NamesList detail={column} />
            </section>
          ))}
        </div>
      );
    }

    switch (detail.type) {
      case "image":
        return (
          // eslint-disable-next-line @next/next/no-img-element -- a small static asset; keep it off /_next/image
          <img
            key={index}
            className="program-photo"
            src={detail.src}
            alt={detail.alt}
            decoding="async"
          />
        );
      case "link":
        return (
          <p key={index} className="program-detail-link">
            <a href={detail.href}>
              {detail.label}
              <span aria-hidden="true" className="program-detail-link-arrow">
                →
              </span>
            </a>
          </p>
        );
      case "heading":
        return (
          <h4 key={index} className="program-detail-heading">
            {detail.text}
          </h4>
        );
      case "notice":
        return (
          <aside key={index} className="program-notice">
            <p className="program-notice-title">{detail.title}</p>
            {detail.body.map((line) => (
              <p key={line} className="program-notice-body">
                {inline(line)}
              </p>
            ))}
          </aside>
        );
      case "selections":
        return (
          <ul key={index} className="program-selections" aria-label="Your entrées">
            {detail.items.map((person, position) => (
              <li key={position} className="program-selection">
                {person.name ? <span className="program-selection-name">{person.name}</span> : null}
                {person.dish ? (
                  <>
                    <Names item={person.dish} />
                    {person.dish.note ? <span className="program-list-note">{inline(person.dish.note)}</span> : null}
                  </>
                ) : null}
                {person.dietaryNotes ? (
                  <span className="program-selection-dietary">
                    <span className="program-selection-dietary-label">Dietary notes</span>
                    {person.dietaryNotes}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        );
      case "list":
        return detail.style === "roles" ? (
          <dl key={index} className="program-roles" data-odd={detail.items.length % 2 === 1 || undefined}>
            {detail.items.map((item) => (
              <div key={item.label} className="program-role">
                <dt className="program-role-label">{item.label}</dt>
                <dd className="program-role-names">
                  <Names item={item} />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <NamesList key={index} detail={detail} />
        );
      default:
        return (
          <p key={index} className="program-detail-text">
            {inline(detail.text)}
          </p>
        );
    }
  });
}
