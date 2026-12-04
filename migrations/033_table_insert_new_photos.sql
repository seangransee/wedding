-- Table number cards: new photos for eleven cities (Napoli became Amalfi Coast, Hoi An Da Nang,
-- Tokyo Kyoto). The old files are gone from public/table-inserts/, so their crops go too (031
-- re-inserts them on every rerun and this removes them again). The new photos' starting crops are
-- full-size squares; DO NOTHING keeps edits from /admin/table-inserts on reruns.
DELETE FROM wedding_table_insert_crops
WHERE photo IN (
  'bangkok.jpg', 'george-town.jpg', 'gili-air.jpg', 'hoi-an.jpg', 'hong-kong.jpg', 'mexico-city.jpg',
  'munich.jpg', 'napoli.jpg', 'seoul.jpg', 'sofia.jpg', 'tokyo.jpg'
);

INSERT INTO wedding_table_insert_crops (photo, crop_x, crop_y, crop_size)
VALUES
  ('amalfi-coast.jpg', 0, 0.125, 1),
  ('bangkok-songkran.jpg', 0, 0.18, 1),
  ('da-nang.jpg', 0, 0.125, 1),
  ('george-town-night.jpg', 0, 0.125, 1),
  ('gili-air-horses.jpg', 0, 0.2189, 1),
  ('hong-kong-ferry.jpg', 0, 0.2189, 1),
  ('kyoto.jpg', 0.025, 0, 1),
  ('mexico-city-teotihuacan.jpg', 0, 0.175, 1),
  ('munich-oktoberfest.jpg', 0, 0.125, 1),
  ('seoul-lanterns.jpg', 0.0628, 0, 1),
  ('sofia-cathedral.jpg', 0, 0.0425, 1)
ON CONFLICT (photo) DO NOTHING;
