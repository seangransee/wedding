-- Table number cards: Da Nang is Hoi An again, with a new photo (a lantern boat on the Thu Bồn
-- river at night). The Da Nang file is gone, so its crop goes too (033 re-inserts it on every rerun
-- and this removes it again). DO NOTHING keeps edits from /admin/table-inserts on reruns.
DELETE FROM wedding_table_insert_crops WHERE photo = 'da-nang.jpg';

INSERT INTO wedding_table_insert_crops (photo, crop_x, crop_y, crop_size)
VALUES ('hoi-an-lanterns.jpg', 0.1, 0.15, 0.85)
ON CONFLICT (photo) DO NOTHING;
