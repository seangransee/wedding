-- Table number cards: a new Jammu photo (a wedding under the red-and-white canopy). The old file is
-- gone, so its crop goes too (031 re-inserts it on every rerun and this removes it again). DO NOTHING
-- keeps edits from /admin/table-inserts on reruns.
DELETE FROM wedding_table_insert_crops WHERE photo = 'jammu.jpg';

INSERT INTO wedding_table_insert_crops (photo, crop_x, crop_y, crop_size)
VALUES ('jammu-wedding.jpg', 0.15, 0, 1)
ON CONFLICT (photo) DO NOTHING;
