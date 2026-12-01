-- Seating chart: saved floor plan versions.
--
-- Every floor plan row (tables, buckets, bubbles, labels, areas, whole-party
-- and per-person assignments, splits, exact seats) belongs to one version, and
-- each version keeps its own room size and seats per round table. The admin
-- shows the versions as tabs; making a new one copies the version on screen.
-- Guests and RSVPs are shared by every version. Deleting a version cascades to
-- all of its rows. The oldest version (the first tab) is the one the attendee
-- export reads.
--
-- The legacy single-row wedding_seating_layout table is left in place, unused
-- after this, because migration 016 reruns its insert on every deploy.
-- Existing rows all move into "Version 1". Safe to rerun.

CREATE TABLE IF NOT EXISTS wedding_seating_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 40),
  room_width INTEGER NOT NULL DEFAULT 1400 CHECK (room_width BETWEEN 480 AND 6000),
  room_height INTEGER NOT NULL DEFAULT 1000 CHECK (room_height BETWEEN 360 AND 6000),
  table_capacity INTEGER NOT NULL DEFAULT 12 CHECK (table_capacity BETWEEN 1 AND 30),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The first version takes over the old layout row. Only when there are no
-- versions at all, so a deleted Version 1 is never brought back.
INSERT INTO wedding_seating_versions (id, name, room_width, room_height, table_capacity)
SELECT
  '00000000-0000-4000-8000-000000000001'::uuid,
  'Version 1',
  COALESCE(layout.room_width, 1400),
  COALESCE(layout.room_height, 1000),
  COALESCE(layout.table_capacity, 12)
FROM (SELECT 1) AS one
LEFT JOIN wedding_seating_layout layout ON layout.id = 1
WHERE NOT EXISTS (SELECT 1 FROM wedding_seating_versions);

-- ADD COLUMN IF NOT EXISTS skips the whole clause (default and foreign key
-- included) once the column exists, so the default only backfills existing
-- rows on the first run. It is dropped right away so the app must always say
-- which version it is writing to.
ALTER TABLE wedding_seating_tables
  ADD COLUMN IF NOT EXISTS version_id UUID NOT NULL
  DEFAULT '00000000-0000-4000-8000-000000000001'
  REFERENCES wedding_seating_versions(id) ON DELETE CASCADE;
ALTER TABLE wedding_seating_tables ALTER COLUMN version_id DROP DEFAULT;

ALTER TABLE wedding_seating_labels
  ADD COLUMN IF NOT EXISTS version_id UUID NOT NULL
  DEFAULT '00000000-0000-4000-8000-000000000001'
  REFERENCES wedding_seating_versions(id) ON DELETE CASCADE;
ALTER TABLE wedding_seating_labels ALTER COLUMN version_id DROP DEFAULT;

ALTER TABLE wedding_seating_areas
  ADD COLUMN IF NOT EXISTS version_id UUID NOT NULL
  DEFAULT '00000000-0000-4000-8000-000000000001'
  REFERENCES wedding_seating_versions(id) ON DELETE CASCADE;
ALTER TABLE wedding_seating_areas ALTER COLUMN version_id DROP DEFAULT;

ALTER TABLE wedding_seating_assignments
  ADD COLUMN IF NOT EXISTS version_id UUID NOT NULL
  DEFAULT '00000000-0000-4000-8000-000000000001'
  REFERENCES wedding_seating_versions(id) ON DELETE CASCADE;
ALTER TABLE wedding_seating_assignments ALTER COLUMN version_id DROP DEFAULT;

ALTER TABLE wedding_seating_splits
  ADD COLUMN IF NOT EXISTS version_id UUID NOT NULL
  DEFAULT '00000000-0000-4000-8000-000000000001'
  REFERENCES wedding_seating_versions(id) ON DELETE CASCADE;
ALTER TABLE wedding_seating_splits ALTER COLUMN version_id DROP DEFAULT;

ALTER TABLE wedding_seating_person_assignments
  ADD COLUMN IF NOT EXISTS version_id UUID NOT NULL
  DEFAULT '00000000-0000-4000-8000-000000000001'
  REFERENCES wedding_seating_versions(id) ON DELETE CASCADE;
ALTER TABLE wedding_seating_person_assignments ALTER COLUMN version_id DROP DEFAULT;

ALTER TABLE wedding_seating_seats
  ADD COLUMN IF NOT EXISTS version_id UUID NOT NULL
  DEFAULT '00000000-0000-4000-8000-000000000001'
  REFERENCES wedding_seating_versions(id) ON DELETE CASCADE;
ALTER TABLE wedding_seating_seats ALTER COLUMN version_id DROP DEFAULT;

CREATE INDEX IF NOT EXISTS wedding_seating_tables_version_idx ON wedding_seating_tables (version_id);
CREATE INDEX IF NOT EXISTS wedding_seating_labels_version_idx ON wedding_seating_labels (version_id);
CREATE INDEX IF NOT EXISTS wedding_seating_areas_version_idx ON wedding_seating_areas (version_id);

-- Keys that were one-per-guest become one-per-guest per version.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'wedding_seating_assignments_version_pkey'
      AND conrelid = 'wedding_seating_assignments'::regclass
  ) THEN
    ALTER TABLE wedding_seating_assignments DROP CONSTRAINT IF EXISTS wedding_seating_assignments_pkey;
    ALTER TABLE wedding_seating_assignments
      ADD CONSTRAINT wedding_seating_assignments_version_pkey PRIMARY KEY (version_id, guest_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'wedding_seating_splits_version_pkey'
      AND conrelid = 'wedding_seating_splits'::regclass
  ) THEN
    ALTER TABLE wedding_seating_person_assignments
      DROP CONSTRAINT IF EXISTS wedding_seating_person_assignments_guest_id_fkey;
    ALTER TABLE wedding_seating_splits DROP CONSTRAINT IF EXISTS wedding_seating_splits_pkey;
    ALTER TABLE wedding_seating_splits
      ADD CONSTRAINT wedding_seating_splits_version_pkey PRIMARY KEY (version_id, guest_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'wedding_seating_person_assignments_version_pkey'
      AND conrelid = 'wedding_seating_person_assignments'::regclass
  ) THEN
    ALTER TABLE wedding_seating_person_assignments
      DROP CONSTRAINT IF EXISTS wedding_seating_person_assignments_pkey;
    ALTER TABLE wedding_seating_person_assignments
      ADD CONSTRAINT wedding_seating_person_assignments_version_pkey
      PRIMARY KEY (version_id, guest_id, person_position);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'wedding_seating_person_assignments_split_fk'
      AND conrelid = 'wedding_seating_person_assignments'::regclass
  ) THEN
    ALTER TABLE wedding_seating_person_assignments
      ADD CONSTRAINT wedding_seating_person_assignments_split_fk
      FOREIGN KEY (version_id, guest_id)
      REFERENCES wedding_seating_splits(version_id, guest_id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'wedding_seating_seats_version_person_key'
      AND conrelid = 'wedding_seating_seats'::regclass
  ) THEN
    ALTER TABLE wedding_seating_seats
      DROP CONSTRAINT IF EXISTS wedding_seating_seats_guest_id_person_position_key;
    ALTER TABLE wedding_seating_seats
      ADD CONSTRAINT wedding_seating_seats_version_person_key
      UNIQUE (version_id, guest_id, person_position);
  END IF;

  -- One sweetheart table per version. Recreated under migration 016's name so
  -- its CREATE UNIQUE INDEX IF NOT EXISTS keeps skipping on reruns.
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'wedding_seating_tables_one_sweetheart_idx'
      AND indexdef LIKE '%version_id%'
  ) THEN
    DROP INDEX IF EXISTS wedding_seating_tables_one_sweetheart_idx;
    CREATE UNIQUE INDEX wedding_seating_tables_one_sweetheart_idx
      ON wedding_seating_tables (version_id, kind)
      WHERE kind = 'sweetheart';
  END IF;
END;
$$;
