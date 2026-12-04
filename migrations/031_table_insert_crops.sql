-- Table number inserts (/admin/table-inserts): one square crop per photo in
-- public/table-inserts/, keyed by file name. crop_x and crop_y are the crop's
-- left and top edges as fractions of the photo's width and height; crop_size is
-- its side as a fraction of the photo's shorter side (see TableInsertCrop in
-- src/lib/table-inserts.ts). A photo with no row is cropped to its centered square.
CREATE TABLE IF NOT EXISTS wedding_table_insert_crops (
  photo TEXT PRIMARY KEY CHECK (photo ~ '^[a-z0-9-]+\.jpg$'),
  crop_x DOUBLE PRECISION NOT NULL CHECK (crop_x >= 0 AND crop_x < 1),
  crop_y DOUBLE PRECISION NOT NULL CHECK (crop_y >= 0 AND crop_y < 1),
  crop_size DOUBLE PRECISION NOT NULL CHECK (crop_size >= 0.2 AND crop_size <= 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The crops the first printed design used. DO NOTHING keeps later edits on every rerun.
INSERT INTO wedding_table_insert_crops (photo, crop_x, crop_y, crop_size)
VALUES
  ('bangkok.jpg', 0, 0.125, 1),
  ('chiang-mai.jpg', 0.125, 0, 1),
  ('george-town.jpg', 0.125, 0, 1),
  ('gili-air.jpg', 0.125, 0, 1),
  ('hoi-an.jpg', 0.125, 0, 1),
  ('hong-kong.jpg', 0.125, 0, 1),
  ('istanbul.jpg', 0.0375, 0, 1),
  ('jammu.jpg', 0.125, 0, 1),
  ('luang-prabang.jpg', 0.125, 0, 1),
  ('mexico-city.jpg', 0.125, 0, 1),
  ('montreal.jpg', 0.125, 0, 1),
  ('moscow.jpg', 0, 0.22, 1),
  ('munich.jpg', 0.125, 0, 1),
  ('napoli.jpg', 0.125, 0, 1),
  ('paris.jpg', 0.125, 0, 1),
  ('prague.jpg', 0.125, 0, 1),
  ('san-francisco.jpg', 0.04, 0.3, 0.8319),
  ('seoul.jpg', 0.125, 0, 1),
  ('sofia.jpg', 0.125, 0, 1),
  ('suzhou.jpg', 0.0758, 0.13, 0.8992),
  ('tokyo.jpg', 0.2, 0, 1)
ON CONFLICT (photo) DO NOTHING;
