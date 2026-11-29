import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGuestPageData, listShowerbagInvitees } from "@/lib/db";
import { EMPTY_MAILING_ADDRESS } from "@/lib/mailing-address";
import { WEDDING_DETAILS } from "../wedding-details";
import { WeddingPageShell } from "../wedding-page-shell";
import { RsvpForm } from "./rsvp-form";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getGuestPageData(slug);

  if (!data) {
    return {
      title: "Invitation not found",
    };
  }

  const isAttending = data.rsvp?.status === "yes";
  // The query string only changes the URL so link-preview caches pick up the attending image.
  const imageUrl = `/${slug}/opengraph-image${isAttending ? "?rsvp=yes" : ""}`;
  const shareTitle = isAttending
    ? `${data.guest.name}, wedding details inside`
    : `${data.guest.name}, you're invited!`;
  const description = isAttending
    ? "Schedule, hotels, and details for Sean and Lexi's wedding."
    : "RSVP for Sean and Lexi's wedding.";

  return {
    title: "Sexi Wedding",
    description,
    openGraph: {
      title: shareTitle,
      description,
      type: "website",
      locale: "en_US",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: isAttending
            ? `${data.guest.name}, wedding details for Sean and Lexi's wedding inside.`
            : `${data.guest.name}, you're invited to Sean and Lexi's wedding.`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [imageUrl],
    },
  };
}

export default async function GuestPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getGuestPageData(slug);

  if (!data) {
    notFound();
  }

  const attendeeDetails = Array.from(
    { length: data.rsvp?.attendingCount ?? 0 },
    (_, index) => {
      const attendee = data.attendees.find((entry) => entry.position === index + 1);

      return {
        fullName: attendee?.fullName ?? "",
        mealType: attendee?.mealType ?? null,
        dietaryNotes: attendee?.dietaryNotes ?? "",
      };
    },
  );
  // Keep the RSVP form in the hero until a "yes" includes every place-card name and meal.
  const rsvpDetailsComplete = attendeeDetails.every(
    (attendee) => attendee.fullName.trim() !== "" && attendee.mealType !== null,
  );
  const hasCompletedRsvp = data.rsvp?.status === "yes" && rsvpDetailsComplete;

  // Showerbag shows only to invitations with something typed in the admin Showerbag column.
  // Parties of more than one (attending count once they say yes, otherwise max guests)
  // also see "<first word> only", e.g. "Alec Bronder" -> "Alec only".
  const showerbagName = data.guest.showerbag.trim();
  const partySize = data.rsvp?.status === "yes" ? (data.rsvp.attendingCount ?? 0) : data.guest.guestCount;
  const showerbag = showerbagName
    ? {
        invitees: await listShowerbagInvitees(),
        onlyLabel: partySize > 1 ? `${showerbagName.split(/\s+/)[0]} only` : null,
      }
    : null;

  return (
    <WeddingPageShell
      calendarWebsiteUrl={new URL(slug, WEDDING_DETAILS.websiteUrl).toString()}
      panelId="rsvp"
      panelNavLabel="RSVP"
      showHotelBlocks
      showFridayWelcome={data.guest.friDin}
      showRehearsal={data.guest.reh}
      showGiard={data.guest.giard}
      showGroomsmenPhotos={data.guest.groomsmenPhotos}
      showerbag={showerbag}
      scheduleFirst={data.rsvp?.status === "no" || hasCompletedRsvp}
      hasCompletedRsvp={hasCompletedRsvp}
      guestSlug={slug}
      panel={
        <RsvpForm
          slug={slug}
          guestName={data.guest.name}
          guestCount={data.guest.guestCount}
          fuckYes={data.guest.fuckYes}
          initialStatus={data.rsvp?.status ?? ""}
          initialAttendingCount={data.rsvp?.attendingCount ?? null}
          initialAttendeeDetails={attendeeDetails}
          initialMailingAddress={data.rsvp?.mailingAddress ?? EMPTY_MAILING_ADDRESS}
        />
      }
    />
  );
}
