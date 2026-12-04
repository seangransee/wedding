import { cookies } from "next/headers";
import Link from "next/link";
import { ADMIN_COOKIE_NAME, ADMIN_PASSWORD } from "@/lib/cookies";
import {
  listGuestsWithRsvps,
  listRsvpAuditEvents,
  type RsvpAttendeeDetails,
} from "@/lib/db";
import { formatMailingAddress } from "@/lib/mailing-address";
import { AttendeeExportButtons } from "./attendee-export-buttons";
import {
  AddGuestForm,
  AdminCsvExportButton,
  AdminLoginForm,
  GuestTable,
  IncompleteSection,
  InvitationLinkButtons,
  LocalAuditTimestamp,
  type AdminSortDirection,
  type AdminSortKey,
} from "./admin-client";
import {
  calculateRsvpSummaryCounts,
  findIncompleteRsvps,
  type MissingAttendeeDetails,
} from "./rsvp-summary";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin - Sexi Wedding",
};

type AdminPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

async function getIsAdminLoggedIn() {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_COOKIE_NAME)?.value === ADMIN_PASSWORD;
}

function rsvpLabel(status: string | null) {
  if (status === "yes") {
    return "Yes";
  }
  if (status === "no") {
    return "No";
  }
  if (status === "deciding") {
    return "Still deciding";
  }
  return "No response";
}

function rsvpClassName(status: string | null) {
  if (status === "yes") {
    return "border-[#047857] bg-[#d1fae5] text-[#065f46]";
  }
  if (status === "no") {
    return "border-[#dc2626] bg-[#fee2e2] text-[#991b1b]";
  }
  if (status === "deciding") {
    return "border-[#d97706] bg-[#fef3c7] text-[#92400e]";
  }
  return "border-[#64748b] bg-[#e2e8f0] text-[#334155]";
}

function mealLabel(mealType: RsvpAttendeeDetails["mealType"]) {
  if (mealType === "beef") {
    return "Beef";
  }
  if (mealType === "fish") {
    return "Fish";
  }
  if (mealType === "vegetarian") {
    return "Vegetarian";
  }
  return "";
}

function attendeeDetailsSummary(attendees: RsvpAttendeeDetails[]) {
  return attendees
    .map((attendee, index) => {
      const name = attendee.fullName || `Guest ${index + 1}`;
      const meal = mealLabel(attendee.mealType);
      const notes = attendee.dietaryNotes.trim();
      const details = [meal, notes].filter(Boolean).join(", ");

      return details ? `${name} (${details})` : name;
    })
    .filter(Boolean)
    .join("; ");
}

function missingDetailsLabel(attendee: MissingAttendeeDetails) {
  const missing = [
    attendee.missingName ? "place card" : "",
    attendee.missingMeal ? "meal" : "",
  ].filter(Boolean);
  const who = attendee.fullName || `Guest ${attendee.position}`;

  return `${who}: needs ${missing.join(" + ")}`;
}

function guestContactLine(guest: { phoneNumber: string; emailAddress: string }) {
  return [guest.phoneNumber.trim(), guest.emailAddress.trim()].filter(Boolean).join(" · ");
}

function getSearchParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function getSortKey(value: string | undefined): AdminSortKey {
  if (
    value === "name" ||
    value === "max" ||
    value === "invite" ||
    value === "rsvp" ||
    value === "attending" ||
    value === "friDin" ||
    value === "friDinComing" ||
    value === "reh" ||
    value === "fuckYes" ||
    value === "giard" ||
    value === "groomsmenPhotos" ||
    value === "showerbag"
  ) {
    return value;
  }

  return "default";
}

function getSortDirection(value: string | undefined): AdminSortDirection {
  return value === "desc" ? "desc" : "asc";
}

function sortDirectionMultiplier(direction: AdminSortDirection) {
  return direction === "asc" ? 1 : -1;
}

function rsvpSortValue(status: string | null) {
  if (status === "yes") {
    return 1;
  }
  if (status === "deciding") {
    return 2;
  }
  if (status === "no") {
    return 3;
  }
  return 4;
}

function sortGuests<T extends { name: string; guestCount: number; inviteSent: boolean; rsvpStatus: string | null; attendingCount: number | null; friDin: boolean; friDinComing: boolean; reh: boolean; fuckYes: boolean; giard: boolean; groomsmenPhotos: boolean; showerbag: string; sortOrder: number; id: number }>(
  guests: T[],
  sortKey: AdminSortKey,
  sortDirection: AdminSortDirection,
) {
  const sortedGuests = [...guests];

  if (sortKey === "default") {
    return sortedGuests.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  }

  const multiplier = sortDirectionMultiplier(sortDirection);

  return sortedGuests.sort((a, b) => {
    if (sortKey === "name") {
      return multiplier * (a.name.localeCompare(b.name) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "max") {
      return multiplier * (a.guestCount - b.guestCount || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "invite") {
      return multiplier * (Number(a.inviteSent) - Number(b.inviteSent) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "rsvp") {
      return multiplier * (rsvpSortValue(a.rsvpStatus) - rsvpSortValue(b.rsvpStatus) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "friDin") {
      return multiplier * (Number(a.friDin) - Number(b.friDin) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "friDinComing") {
      return multiplier * (Number(a.friDinComing) - Number(b.friDinComing) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "reh") {
      return multiplier * (Number(a.reh) - Number(b.reh) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "fuckYes") {
      return multiplier * (Number(a.fuckYes) - Number(b.fuckYes) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "giard") {
      return multiplier * (Number(a.giard) - Number(b.giard) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "groomsmenPhotos") {
      return multiplier * (Number(a.groomsmenPhotos) - Number(b.groomsmenPhotos) || a.sortOrder - b.sortOrder);
    }
    if (sortKey === "showerbag") {
      // Blank Showerbag cells sort after filled ones when ascending.
      const aShowerbag = a.showerbag.trim();
      const bShowerbag = b.showerbag.trim();
      return multiplier * (
        Number(!aShowerbag) - Number(!bShowerbag) ||
        aShowerbag.localeCompare(bShowerbag) ||
        a.sortOrder - b.sortOrder
      );
    }

    return multiplier * ((a.attendingCount ?? 0) - (b.attendingCount ?? 0) || a.sortOrder - b.sortOrder);
  });
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const isAdmin = await getIsAdminLoggedIn();

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-[#fde8f1] px-6 py-12 text-[#4a1027]">
        <section className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-xl flex-col items-center justify-center text-center">
          <p
            className="text-4xl text-[#be185d] sm:text-5xl"
            style={{ fontFamily: "var(--font-brand-script)", fontWeight: 400 }}
          >
            Sean + Lexi
          </p>
          <h1 className="mt-5 text-4xl font-semibold text-[#8f2448] sm:text-5xl">
            Wedding admin
          </h1>
          <p className="mt-4 max-w-md text-base text-[#4a1027]/75">
            Enter the admin password to manage invitation links and RSVP responses.
          </p>
          <div className="mt-8 w-full rounded-lg border border-[#df7fa3] bg-[#fff8fb]/85 p-6 shadow-[0_30px_80px_-50px_rgba(143,36,72,0.9)]">
            <AdminLoginForm />
          </div>
        </section>
      </main>
    );
  }

  const [guests, auditEvents] = await Promise.all([
    listGuestsWithRsvps(),
    listRsvpAuditEvents(),
  ]);
  const resolvedSearchParams = (await searchParams) ?? {};
  const activeSortKey = getSortKey(getSearchParam(resolvedSearchParams, "sort"));
  const activeDirection = getSortDirection(getSearchParam(resolvedSearchParams, "dir"));
  const sortedGuests = sortGuests(guests, activeSortKey, activeDirection);
  const isDefaultSort = activeSortKey === "default";
  const { yesCount, yesMaybeCount, yesMaybeNoResponseCount, friDinnerCount, friDinnerComingCount } =
    calculateRsvpSummaryCounts(guests);
  const incomplete = findIncompleteRsvps(guests);
  const incompleteCount =
    incomplete.awaitingResponse.length + incomplete.missingDetails.length;

  return (
    <main className="min-h-screen bg-[#f9d8e6] px-3 py-3 text-[#4a1027] sm:px-4">
      <section className="mx-auto max-w-[96rem] border border-[#df7fa3] bg-[#fff1f7] shadow-[0_18px_50px_-38px_rgba(143,36,72,0.8)]">
        <div className="flex flex-col gap-2 border-b border-[#df7fa3] bg-[#f4bfd2] px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <p
              className="text-xl leading-none text-[#be185d]"
              style={{ fontFamily: "var(--font-brand-script)", fontWeight: 400 }}
            >
              Sean + Lexi = Sexi
            </p>
            <h1 className="mt-1 text-xl font-semibold leading-none text-[#7a1239]">
              RSVP admin
            </h1>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/admin/seating"
              className="inline-flex h-8 items-center justify-center border border-[#7a1239] bg-[#9f1d52] px-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#fff8fb] transition hover:bg-[#bd2867]"
            >
              Seating chart
            </Link>
            <Link
              href="/admin/table-inserts"
              className="inline-flex h-8 items-center justify-center border border-[#df7fa3] bg-[#fff8fb] px-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#7a1239] transition hover:border-[#be185d] hover:bg-[#fff1f7]"
            >
              Table numbers
            </Link>
            <Link
              href="/admin/photos"
              className="inline-flex h-8 items-center justify-center border border-[#df7fa3] bg-[#fff8fb] px-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#7a1239] transition hover:border-[#be185d] hover:bg-[#fff1f7]"
            >
              Edit photos
            </Link>
            <Link
              href="/program"
              className="inline-flex h-8 items-center justify-center border border-[#df7fa3] bg-[#fff8fb] px-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#7a1239] transition hover:border-[#be185d] hover:bg-[#fff1f7]"
            >
              Program
            </Link>
            <Link
              href="/program-admin"
              className="inline-flex h-8 items-center justify-center border border-[#df7fa3] bg-[#fff8fb] px-3 text-xs font-semibold uppercase tracking-[0.08em] text-[#7a1239] transition hover:border-[#be185d] hover:bg-[#fff1f7]"
            >
              Program preview
            </Link>
            <AdminCsvExportButton auditEvents={auditEvents} guests={sortedGuests} />
            <AttendeeExportButtons />
            <div className="grid grid-cols-1 overflow-hidden border border-[#df7fa3] bg-[#fff8fb] text-xs sm:grid-cols-5">
              <div className="border-r border-[#efb5c9] px-2 py-1">
                <span className="text-[#8f5070]">Yes</span>
                <span className="ml-2 font-semibold tabular-nums text-[#8f2448]">
                  {yesCount}
                </span>
              </div>
              <div className="border-r border-[#efb5c9] px-2 py-1">
                <span className="text-[#8f5070]">Yes+Maybe</span>
                <span className="ml-2 font-semibold tabular-nums text-[#a33a62]">
                  {yesMaybeCount}
                </span>
              </div>
              <div className="border-r border-[#efb5c9] px-2 py-1">
                <span className="text-[#8f5070]">Yes+Maybe+No Response</span>
                <span className="ml-2 font-semibold tabular-nums text-[#7a1239]">
                  {yesMaybeNoResponseCount}
                </span>
              </div>
              <div className="border-r border-[#efb5c9] px-2 py-1">
                <span className="text-[#8f5070]">Fri Dinner Invited</span>
                <span className="ml-2 font-semibold tabular-nums text-[#7a1239]">
                  {friDinnerCount}
                </span>
              </div>
              <div className="px-2 py-1">
                <span className="text-[#8f5070]">Fri Dinner Coming</span>
                <span className="ml-2 font-semibold tabular-nums text-[#7a1239]">
                  {friDinnerComingCount}
                </span>
              </div>
            </div>
          </div>
        </div>

        <IncompleteSection count={incompleteCount}>
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <div className="border-b border-[#df7fa3] lg:border-r lg:border-b-0">
              <div className="flex items-center justify-between border-b border-[#efb5c9] bg-[#ffeaf2] px-3 py-1.5 text-xs">
                <span className="font-semibold text-[#8f2448]">Haven&apos;t said yes or no</span>
                <span className="tabular-nums text-[#8f5070]">{incomplete.awaitingResponse.length}</span>
              </div>
              <div className="max-h-[24rem] overflow-auto bg-[#fff8fb]">
                {incomplete.awaitingResponse.length === 0 ? (
                  <p className="px-3 py-4 text-center text-sm text-[#8f5070]">
                    Everyone has answered yes or no.
                  </p>
                ) : (
                  <ul className="text-xs">
                    {incomplete.awaitingResponse.map((guest) => {
                      const contact = guestContactLine(guest);
                      return (
                        <li
                          key={guest.id}
                          className="flex items-start gap-2 border-b border-[#efb5c9] px-3 py-1.5 odd:bg-[#fff8fb] even:bg-[#ffeaf2]"
                        >
                          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-semibold text-[#4a1027]">{guest.name}</span>
                            <span className={`inline-flex border px-1.5 py-px text-[0.65rem] font-semibold ${rsvpClassName(guest.rsvpStatus)}`}>
                              {rsvpLabel(guest.rsvpStatus)}
                            </span>
                            {guest.inviteSent ? null : (
                              <span className="border border-dashed border-[#c084a0] px-1.5 py-px text-[0.65rem] text-[#8f5070]">
                                Invite not sent
                              </span>
                            )}
                            <span className="font-mono text-[0.68rem] text-[#be185d]">/{guest.slug}</span>
                            {contact ? (
                              <span className="w-full text-[0.7rem] text-[#7d3150]">{contact}</span>
                            ) : null}
                          </div>
                          <InvitationLinkButtons className="shrink-0" name={guest.name} slug={guest.slug} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between border-b border-[#efb5c9] bg-[#ffeaf2] px-3 py-1.5 text-xs">
                <span className="font-semibold text-[#8f2448]">Yes, missing place card or meal</span>
                <span className="tabular-nums text-[#8f5070]">{incomplete.missingDetails.length}</span>
              </div>
              <div className="max-h-[24rem] overflow-auto bg-[#fff8fb]">
                {incomplete.missingDetails.length === 0 ? (
                  <p className="px-3 py-4 text-center text-sm text-[#8f5070]">
                    Every yes has place cards and meals.
                  </p>
                ) : (
                  <ul className="text-xs">
                    {incomplete.missingDetails.map(({ guest, attendees }) => {
                      const contact = guestContactLine(guest);
                      return (
                        <li
                          key={guest.id}
                          className="flex items-start gap-2 border-b border-[#efb5c9] px-3 py-1.5 odd:bg-[#fff8fb] even:bg-[#ffeaf2]"
                        >
                          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-semibold text-[#4a1027]">{guest.name}</span>
                            <span className="tabular-nums text-[#8f5070]">
                              {guest.attendingCount} attending
                            </span>
                            <span className="font-mono text-[0.68rem] text-[#be185d]">/{guest.slug}</span>
                            <ul className="w-full text-[0.7rem] text-[#991b1b]">
                              {attendees.map((attendee) => (
                                <li key={attendee.position}>{missingDetailsLabel(attendee)}</li>
                              ))}
                            </ul>
                            {contact ? (
                              <span className="w-full text-[0.7rem] text-[#7d3150]">{contact}</span>
                            ) : null}
                          </div>
                          <InvitationLinkButtons className="shrink-0" name={guest.name} slug={guest.slug} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </IncompleteSection>

        <AddGuestForm />

        <div className="overflow-auto bg-[#fff8fb]">
          <GuestTable
            activeDirection={activeDirection}
            activeSortKey={activeSortKey}
            guests={sortedGuests}
            isDefaultSort={isDefaultSort}
          />
        </div>

        <div className="border-t border-[#df7fa3] bg-[#fff1f7]">
          <div className="flex items-center justify-between border-b border-[#df7fa3] bg-[#f4bfd2] px-3 py-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#7a1239]">
              RSVP edit history
            </h2>
            <span className="text-xs tabular-nums text-[#8f5070]">
              {auditEvents.length} event{auditEvents.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="max-h-[28rem] overflow-auto bg-[#fff8fb]">
            <table className="w-full min-w-[84rem] border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#eca8c0] text-[0.65rem] uppercase tracking-[0.08em] text-[#651735]">
                <tr>
                  <th className="w-52 border-r border-b border-[#df7fa3] px-2 py-1.5 font-semibold">Timestamp</th>
                  <th className="w-32 border-r border-b border-[#df7fa3] px-2 py-1.5 font-semibold">Change</th>
                  <th className="border-r border-b border-[#df7fa3] px-2 py-1.5 font-semibold">Guest</th>
                  <th className="w-36 border-r border-b border-[#df7fa3] px-2 py-1.5 font-semibold">RSVP</th>
                  <th className="w-16 border-r border-b border-[#df7fa3] px-2 py-1.5 text-right font-semibold">
                    Count
                  </th>
                  <th className="border-r border-b border-[#df7fa3] px-2 py-1.5 font-semibold">Place cards / meals</th>
                  <th className="w-72 border-b border-[#df7fa3] px-2 py-1.5 font-semibold">Mailing address</th>
                </tr>
              </thead>
              <tbody>
                {auditEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border-b border-[#efb5c9] px-2 py-6 text-center text-sm text-[#8f5070]">
                      No RSVP edits have been saved yet.
                    </td>
                  </tr>
                ) : (
                  auditEvents.map((event) => (
                    <tr key={event.id} className="odd:bg-[#fff8fb] even:bg-[#ffeaf2] hover:bg-[#ffd8e8]">
                      <td className="border-r border-b border-[#efb5c9] px-2 py-1 font-mono text-[0.7rem] tabular-nums text-[#7d3150]">
                        <LocalAuditTimestamp value={event.createdAt} />
                      </td>
                      <td className="border-r border-b border-[#efb5c9] px-2 py-1 font-semibold text-[#8f2448]">
                        RSVP changed
                      </td>
                      <td className="border-r border-b border-[#efb5c9] px-2 py-1">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-[#4a1027]">{event.guestNameCurrent}</span>
                          <span className="font-mono text-[0.68rem] text-[#be185d]">/{event.guestSlug}</span>
                        </div>
                      </td>
                      <td className="border-r border-b border-[#efb5c9] px-2 py-1">
                        {event.status ? (
                          <span className={`inline-flex min-w-24 justify-center border px-1.5 py-0.5 font-semibold ${rsvpClassName(event.status)}`}>
                            {rsvpLabel(event.status)}
                          </span>
                        ) : null}
                      </td>
                      <td className="border-r border-b border-[#efb5c9] px-2 py-1 text-right font-mono tabular-nums">
                        {event.attendingCount ?? ""}
                      </td>
                      <td className="border-r border-b border-[#efb5c9] px-2 py-1 text-[#4a1027]">
                        {attendeeDetailsSummary(event.attendeeDetails)}
                      </td>
                      <td className="border-b border-[#efb5c9] px-2 py-1 text-[#4a1027]">
                        {formatMailingAddress(event.mailingAddress)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
