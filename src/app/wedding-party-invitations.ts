// Wedding party members' invitations, keyed by slug. `only` names the member alone (events
// their partner isn't part of) and `party` names everyone on the invitation. Groomsmen see the
// Saturday groomsmen events. (Groomsmen-only Wedding Party photos follow the admin
// `groomsmen_photos` flag instead.)
type WeddingPartyInvitation = {
  only: string;
  party: string;
  groomsman?: boolean;
};

const WEDDING_PARTY_INVITATIONS: Record<string, WeddingPartyInvitation> = {
  "andrew-and-liz": { only: "Andrew only", party: "Andrew and Liz", groomsman: true },
  "no-yee-allowed": { only: "Melissa only", party: "Melissa and Taylor" },
  potato: { only: "Mark only", party: "Mark and Daniella", groomsman: true },
  "natalie-and-cameron": { only: "Natalie only", party: "Natalie and Cameron" },
  daddy: { only: "Alec only", party: "Alec and Maria", groomsman: true },
  "alanna-and-yuri": { only: "Alanna only", party: "Alanna and Yuri" },
};

export function getWeddingPartyInvitation(guestSlug: string | undefined) {
  return guestSlug ? WEDDING_PARTY_INVITATIONS[guestSlug] : undefined;
}
