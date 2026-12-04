-- Table number cards: a new Mexico City photo (lucha libre at Arena México on Día de Muertos). The
-- old file is gone, so its crop goes too (033 re-inserts it on every rerun and this removes it
-- again). DO NOTHING keeps edits from /admin/table-inserts on reruns.
DELETE FROM wedding_table_insert_crops WHERE photo = 'mexico-city-teotihuacan.jpg';

INSERT INTO wedding_table_insert_crops (photo, crop_x, crop_y, crop_size)
VALUES ('mexico-city-lucha.jpg', 0, 0.0625, 1)
ON CONFLICT (photo) DO NOTHING;
