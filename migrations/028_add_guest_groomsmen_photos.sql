-- Groomsmen photos flag: shows the groomsmen-only Wedding Party photos on an invitation.
-- Seeds the three invitations that had them hard-coded (Andrew, Mark, Alec) only when the
-- column is first created, so later admin edits survive reruns.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'wedding_guests'
      AND column_name = 'groomsmen_photos'
  ) THEN
    ALTER TABLE wedding_guests
    ADD COLUMN groomsmen_photos BOOLEAN NOT NULL DEFAULT false;

    UPDATE wedding_guests
    SET groomsmen_photos = true
    WHERE slug IN ('andrew-and-liz', 'potato', 'daddy');
  END IF;
END
$$;
