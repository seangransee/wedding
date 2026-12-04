-- Table number cards: new Istanbul (the Blue Mosque courtyard) and Montréal (Mount Royal at sunrise)
-- photos. The old files are gone, so their crops go too (031 re-inserts them on every rerun and this
-- removes them again). DO NOTHING keeps edits from /admin/table-inserts on reruns.
DELETE FROM wedding_table_insert_crops WHERE photo IN ('istanbul.jpg', 'montreal.jpg');

INSERT INTO wedding_table_insert_crops (photo, crop_x, crop_y, crop_size)
VALUES
  ('istanbul-blue-mosque.jpg', 0, 0.22, 1),
  ('montreal-sunrise.jpg', 0.2, 0.1, 0.9)
ON CONFLICT (photo) DO NOTHING;
