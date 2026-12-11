const WEDDING_WEBSITE_URL = "https://sexiwedding.com";

type WeddingCalendarUrlOptions = {
  websiteUrl?: string;
  descriptionIntro?: string;
};

export function getWeddingCalendarUrl({
  websiteUrl = WEDDING_WEBSITE_URL,
  descriptionIntro = "Sean + Lexi = Sexi",
}: WeddingCalendarUrlOptions = {}) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Sean & Lexi's Wedding",
    dates: "20261212/20261213",
    location:
      "The Blackstone, Autograph Collection, 636 South Michigan Avenue, Chicago, IL 60605, USA",
    details: `${descriptionIntro}\n\n${websiteUrl}`,
  });

  params.append("sprop", `website:${websiteUrl}`);

  return `https://www.google.com/calendar/render?${params.toString()}`;
}

export function getWelcomePartyCalendarUrl({
  websiteUrl = WEDDING_WEBSITE_URL,
}: Pick<WeddingCalendarUrlOptions, "websiteUrl"> = {}) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Welcome Party – Sean & Lexi's Wedding",
    dates: "20261211T173000/20261211T200000",
    ctz: "America/Chicago",
    location: "Exchequer Restaurant & Pub, 226 S Wabash Ave, Chicago, IL 60604, USA",
    details: `Speakeasy Bar at Exchequer Restaurant & Pub\n\n${websiteUrl}`,
  });

  params.append("sprop", `website:${websiteUrl}`);

  return `https://www.google.com/calendar/render?${params.toString()}`;
}

export function getAfterpartyCalendarUrl({
  websiteUrl = WEDDING_WEBSITE_URL,
}: Pick<WeddingCalendarUrlOptions, "websiteUrl"> = {}) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Afterparty – Sean & Lexi's Wedding",
    dates: "20261213T000000/20261213T020000",
    ctz: "America/Chicago",
    location:
      "The Blackstone, Autograph Collection, 636 South Michigan Avenue, Chicago, IL 60605, USA",
    details: `Afterparty in the Presidential Suite, room 1015, at The Blackstone Hotel\n\n${websiteUrl}`,
  });

  params.append("sprop", `website:${websiteUrl}`);

  return `https://www.google.com/calendar/render?${params.toString()}`;
}

export function getRehearsalCalendarUrl({
  websiteUrl = WEDDING_WEBSITE_URL,
}: Pick<WeddingCalendarUrlOptions, "websiteUrl"> = {}) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Wedding Rehearsal – Sean & Lexi's Wedding",
    dates: "20261211T160000/20261211T170000",
    ctz: "America/Chicago",
    location:
      "The Blackstone, Autograph Collection, 636 South Michigan Avenue, Chicago, IL 60605, USA",
    details: `Wedding rehearsal at The Blackstone Hotel\n\n${websiteUrl}`,
  });

  params.append("sprop", `website:${websiteUrl}`);

  return `https://www.google.com/calendar/render?${params.toString()}`;
}

export function getShowerbagCalendarUrl({
  websiteUrl = WEDDING_WEBSITE_URL,
}: Pick<WeddingCalendarUrlOptions, "websiteUrl"> = {}) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Showerbag – Sean & Lexi's Wedding",
    dates: "20261211T203000/20261211T213000",
    ctz: "America/Chicago",
    location:
      "The Blackstone, Autograph Collection, 636 South Michigan Avenue, Chicago, IL 60605, USA",
    details: `Showerbag in room 609 at The Blackstone Hotel\n\n${websiteUrl}`,
  });

  params.append("sprop", `website:${websiteUrl}`);

  return `https://www.google.com/calendar/render?${params.toString()}`;
}

export const WEDDING_DETAILS = {
  brand: "Sean + Lexi = Sexi",
  dateLabel: "December 12, 2026",
  venueName: "The Blackstone Hotel",
  locationLabel: "Chicago, IL",
  mapUrl: "https://maps.app.goo.gl/UKgUKENz1W4efCC7A",
  websiteUrl: WEDDING_WEBSITE_URL,
  calendarUrl: getWeddingCalendarUrl(),
};
