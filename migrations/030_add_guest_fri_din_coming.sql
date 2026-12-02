-- Fri Din Coming flag: the Friday dinner invitations that are actually coming.
-- Always a subset of fri_din (enforced by the check constraint below and by
-- updateGuestFriDin / updateGuestFriDinComing). When the column is first
-- created, everyone already invited to Friday dinner is backfilled as coming,
-- so later admin edits survive reruns.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'wedding_guests'
      AND column_name = 'fri_din_coming'
  ) THEN
    ALTER TABLE wedding_guests
    ADD COLUMN fri_din_coming BOOLEAN NOT NULL DEFAULT false;

    UPDATE wedding_guests
    SET fri_din_coming = true
    WHERE fri_din;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'wedding_guests_fri_din_coming_requires_fri_din'
  ) THEN
    ALTER TABLE wedding_guests
    ADD CONSTRAINT wedding_guests_fri_din_coming_requires_fri_din
    CHECK (NOT fri_din_coming OR fri_din);
  END IF;
END
$$;
