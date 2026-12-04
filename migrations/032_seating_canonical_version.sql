-- The canonical floor plan version: the one exports (attendee PDF/CSV), the
-- table number cards, and the seating chart's default tab use. At most one.
-- When the column is first created, "18 tables, max 12" becomes canonical (if
-- it exists); later changes from the seating chart survive reruns because the
-- update only runs while no version is canonical. With none, readers fall back
-- to the oldest version.
ALTER TABLE wedding_seating_versions
ADD COLUMN IF NOT EXISTS canonical BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS wedding_seating_versions_one_canonical
ON wedding_seating_versions (canonical)
WHERE canonical;

UPDATE wedding_seating_versions
SET canonical = true
WHERE id = (
    SELECT id
    FROM wedding_seating_versions
    WHERE name = '18 tables, max 12'
    ORDER BY created_at DESC, id DESC
    LIMIT 1
  )
  AND NOT EXISTS (SELECT 1 FROM wedding_seating_versions WHERE canonical);
