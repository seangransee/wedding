-- Table number cards: a new Hong Kong photo (the Hong Kong Sevens at Kai Tak Stadium). The ferry
-- photo is gone, so its crop goes too (033 re-inserts it on every rerun and this removes it again).
-- DO NOTHING keeps edits from /admin/table-inserts on reruns.
DELETE FROM wedding_table_insert_crops WHERE photo = 'hong-kong-ferry.jpg';

INSERT INTO wedding_table_insert_crops (photo, crop_x, crop_y, crop_size)
VALUES ('hong-kong-sevens.jpg', 0, 0.1, 1)
ON CONFLICT (photo) DO NOTHING;
