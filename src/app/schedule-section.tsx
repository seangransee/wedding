import { Fragment } from "react";
import { CalendarPlus } from "lucide-react";
import { InlineMarkdown, readScheduleDay, type ScheduleEvent } from "./markdown-content";
import {
  getRehearsalCalendarUrl,
  getShowerbagCalendarUrl,
  getWeddingCalendarUrl,
  getWelcomePartyCalendarUrl,
} from "./wedding-details";

type ScheduleSource = {
  fileName: string;
  calendarHref: string;
};

// `footnote` is small print under the Add to calendar pill (the Showerbag guest list).
type ScheduleEventWithCalendar = ScheduleEvent & { calendarHref?: string; footnote?: string };

// Each schedule file holds one day; files for the same day merge under one date heading.
function buildScheduleDays(sourcesByDay: ScheduleSource[][]) {
  return sourcesByDay
    .filter((sources) => sources.length > 0)
    .map((sources) => {
      const parsed = sources.map((source) => ({ ...readScheduleDay(source.fileName), source }));
      const events: ScheduleEventWithCalendar[] = parsed.flatMap(({ events, source }) =>
        // The calendar link belongs to the file's last event (each file has one event today).
        events.map((event, index) => (index === events.length - 1 ? { ...event, calendarHref: source.calendarHref } : event)),
      );

      return {
        weekday: parsed[0].weekday,
        date: parsed[0].date,
        intro: parsed.flatMap((day) => day.intro),
        events,
      };
    });
}

function ScheduleEventCard({ event }: { event: ScheduleEventWithCalendar }) {
  const [venueName, ...venueRest] = event.venue;

  return (
    <li className="schedule-event">
      {event.time ? <p className="schedule-event-time">{event.time}</p> : null}
      <h4 className="schedule-event-title">{event.title}</h4>
      {event.details.map((detail) => (
        <p key={detail} className="schedule-event-detail">
          <InlineMarkdown text={detail} />
        </p>
      ))}
      {venueName ? (
        <address className="schedule-event-venue">
          <span className="schedule-event-venue-name">
            <InlineMarkdown text={venueName} />
          </span>
          {venueRest.map((line) => (
            <span key={line} className="schedule-event-venue-line">
              <InlineMarkdown text={line} />
            </span>
          ))}
        </address>
      ) : null}
      {event.notes.map((note) => (
        <p key={note} className="schedule-event-note">
          <InlineMarkdown text={note} />
        </p>
      ))}
      {event.calendarHref ? (
        <a
          href={event.calendarHref}
          target="_blank"
          rel="noopener noreferrer"
          className="schedule-event-calendar"
          aria-label={`Add ${event.title} to calendar`}
        >
          <CalendarPlus aria-hidden="true" strokeWidth={1.75} />
          Add to calendar
        </a>
      ) : null}
      {event.footnote ? <p className="schedule-event-footnote">{event.footnote}</p> : null}
    </li>
  );
}

// Wedding party invitations (Rehearsal checked in admin) name who each Friday event is for:
// the member alone for the rehearsal, replacing the generic "Wedding party only" line, and the
// whole party for the welcome party. Keyed by invitation slug; other invitations keep the
// Markdown copy as written.
const REHEARSAL_EVENT_TITLE = "Wedding Rehearsal";
const WELCOME_PARTY_EVENT_TITLE = "Welcome Party";
const GENERIC_REHEARSAL_DETAIL = "Wedding party only";
const WEDDING_PARTY_FRIDAY_LABELS: Record<string, { rehearsal: string; welcomeParty: string }> = {
  "andrew-and-liz": { rehearsal: "Andrew only", welcomeParty: "Andrew and Liz" },
  "no-yee-allowed": { rehearsal: "Melissa only", welcomeParty: "Melissa and Taylor" },
  potato: { rehearsal: "Mark only", welcomeParty: "Mark and Daniella" },
  "natalie-and-cameron": { rehearsal: "Natalie only", welcomeParty: "Natalie and Cameron" },
  daddy: { rehearsal: "Alec only", welcomeParty: "Alec and Maria" },
  "alanna-and-yuri": { rehearsal: "Alanna only", welcomeParty: "Alanna and Yuri" },
};

// Shown under the ceremony's dress code line for invitations with the admin's Giard flag.
const GIARD_EVENT_TITLE = "Ceremony & Reception";
const GIARD_DETAIL = "BYO Giard";

// The Showerbag card adds a "<first name> only" line for invitations with more than one
// guest, and lists everyone on the admin's Showerbag list in small print under the calendar link.
export type ShowerbagSchedule = {
  invitees: string[];
  onlyLabel: string | null;
};

const SHOWERBAG_EVENT_TITLE = "Showerbag";

// Non-breaking spaces keep each name on one line when the list wraps.
function keepNameTogether(name: string) {
  return name.replace(/\s+/g, "\u00a0");
}

function showerbagInvitedLine(showerbag: ShowerbagSchedule) {
  return showerbag.invitees.length > 0
    ? `Invited: ${showerbag.invitees.map(keepNameTogether).join(", ")}`
    : undefined;
}

export function ScheduleSection({
  showFridayWelcome,
  showRehearsal,
  showGiard = false,
  showerbag = null,
  guestSlug,
  calendarWebsiteUrl,
}: {
  showFridayWelcome: boolean;
  showRehearsal: boolean;
  showGiard?: boolean;
  showerbag?: ShowerbagSchedule | null;
  guestSlug?: string;
  calendarWebsiteUrl: string;
}) {
  const websiteUrl = calendarWebsiteUrl;
  const fridayLabels = guestSlug ? WEDDING_PARTY_FRIDAY_LABELS[guestSlug] : undefined;
  const days = buildScheduleDays([
    [
      ...(showRehearsal
        ? [{ fileName: "schedule-rehearsal.md", calendarHref: getRehearsalCalendarUrl({ websiteUrl }) }]
        : []),
      ...(showFridayWelcome
        ? [{ fileName: "schedule-friday.md", calendarHref: getWelcomePartyCalendarUrl({ websiteUrl }) }]
        : []),
      ...(showerbag
        ? [{ fileName: "schedule-showerbag.md", calendarHref: getShowerbagCalendarUrl({ websiteUrl }) }]
        : []),
    ],
    [{ fileName: "schedule.md", calendarHref: getWeddingCalendarUrl({ websiteUrl }) }],
  ]).map((day) => ({
    ...day,
    events: day.events.map((event) => {
      if (fridayLabels && event.title === REHEARSAL_EVENT_TITLE) {
        return {
          ...event,
          details: event.details.map((detail) =>
            detail === GENERIC_REHEARSAL_DETAIL ? fridayLabels.rehearsal : detail,
          ),
        };
      }

      if (fridayLabels && event.title === WELCOME_PARTY_EVENT_TITLE) {
        return { ...event, details: [fridayLabels.welcomeParty, ...event.details] };
      }

      if (showGiard && event.title === GIARD_EVENT_TITLE) {
        return { ...event, details: [...event.details, GIARD_DETAIL] };
      }

      if (showerbag && event.title === SHOWERBAG_EVENT_TITLE) {
        return {
          ...event,
          details: showerbag.onlyLabel ? [...event.details, showerbag.onlyLabel] : event.details,
          footnote: showerbagInvitedLine(showerbag),
        };
      }

      return event;
    }),
  }));

  return (
    <section
      id="schedule"
      aria-labelledby="schedule-heading"
      className="relative z-10 mx-auto w-full max-w-5xl scroll-mt-40 sm:scroll-mt-28"
    >
      <div className="guest-panel-surface rounded-lg border border-[#ffd6e4]/60 p-5 sm:p-8 lg:p-10">
        <header className="border-b border-[#ffd6e4]/45 pb-5 text-center sm:pb-6">
          <h2 id="schedule-heading" className="text-4xl font-semibold leading-tight sm:text-6xl">
            Schedule
          </h2>
        </header>
        <div className={`schedule-days ${days.length > 1 ? "schedule-days-multi" : ""}`}>
          {days.map((day, dayIndex) => (
            <Fragment key={day.date}>
              {dayIndex > 0 ? (
                <div className="schedule-day-divider" aria-hidden="true">
                  <span>囍</span>
                </div>
              ) : null}
              <div className="schedule-day">
                <header className="schedule-day-header">
                  {day.weekday ? (
                    <p className="schedule-day-weekday" style={{ fontFamily: "var(--font-brand-script)" }}>
                      {day.weekday}
                    </p>
                  ) : null}
                  <h3 className="schedule-day-date">{day.date}</h3>
                </header>
                {day.intro.map((text) => (
                  <p key={text} className="schedule-day-intro">
                    <InlineMarkdown text={text} />
                  </p>
                ))}
                <ol className="schedule-events">
                  {day.events.map((event) => (
                    <ScheduleEventCard key={event.title} event={event} />
                  ))}
                </ol>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
