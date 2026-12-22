-- One-time menu replacement. Keep every uploaded photo, the logo and all bill snapshots.
-- Zero means price pending and must never be orderable.
BEGIN;
LOCK TABLE "MenuItem" IN ACCESS EXCLUSIVE MODE;
CREATE TEMP TABLE printed_menu ON COMMIT DROP AS
WITH wanted(pos, name, cat, veg, alias) AS (VALUES
  (0, 'Chicken Biriyani', 'Biriyani - Rice', false, 'Chicken Biriyani'),
  (1, 'Beef Biriyani', 'Biriyani - Rice', false, 'Beef Biriyani'),
  (2, 'Shawai Mandi', 'Mandi - Rice', false, 'Shawai Mandi'),
  (3, 'Normal Alfaham', 'Alfaham', false, 'Al Faham Chicken'),
  (4, 'Peri Peri Alfaham', 'Alfaham', false, 'Peri Peri Al Faham'),
  (5, 'Honey Alfaham', 'Alfaham', false, 'Honey Alfaham'),
  (6, 'Pepper Alfaham', 'Alfaham', false, 'Pepper Alfaham'),
  (7, 'Lemon Alfaham', 'Alfaham', false, 'Lemon Alfaham'),
  (8, 'Kondattam Alfaham', 'Alfaham', false, 'Kondattam Alfaham'),
  (9, 'Pollichathu Alfaham', 'Alfaham', false, 'Pollichathu Alfaham'),
  (10, 'Pineapple Juice', 'Fresh Juice', true, 'Pineapple Juice'),
  (11, 'Orange Juice', 'Fresh Juice', true, 'Fresh Orange Juice'),
  (12, 'Grape Juice', 'Fresh Juice', true, 'Grape Juice'),
  (13, 'Apple Juice', 'Fresh Juice', true, 'Apple Juice'),
  (14, 'Lime Juice', 'Fresh Juice', true, 'Lime Juice'),
  (15, 'Chicken Chilli', 'Chinese', false, 'Chicken Chilli'),
  (16, 'Beef Chilli', 'Chinese', false, 'Beef Chilli'),
  (17, 'Beef Roast', 'Chinese', false, 'Beef Roast'),
  (18, 'Beef Fry', 'Chinese', false, 'Beef Fry'),
  (19, 'Chicken Kondattam', 'Chinese', false, 'Chicken Kondattam'),
  (20, 'Beef Kondattam', 'Chinese', false, 'Beef Kondattam'),
  (21, 'Veg Kuruma', 'Veg Curry', true, 'Veg Kuruma'),
  (22, 'Parotta', 'Breads', true, 'Kerala Porotta'),
  (23, 'Chappathi', 'Breads', true, 'Chappathi'),
  (24, 'Kuboos', 'Breads', true, 'Kuboos (2 pc)'),
  (25, 'Mint Tea', 'Tea', true, 'Mint Tea'),
  (26, 'Lemon Tea', 'Tea', true, 'Lemon Tea'),
  (27, 'Black Tea', 'Tea', true, 'Black Tea'),
  (28, 'Coffee', 'Tea', true, 'Coffee'),
  (29, 'Horlicks', 'Tea', true, 'Horlicks'),
  (30, 'Boost', 'Tea', true, 'Boost')
), ids AS (
  SELECT greatest(1000, coalesce(max(substring(id from '^m([0-9]+)$')::int),0)) AS base
  FROM (SELECT id FROM "MenuItem" UNION ALL SELECT id FROM "DishPhoto") used
)
SELECT coalesce(m.id,'m'||(ids.base+w.pos+1)) AS id, w.name, w.cat, w.veg, w.pos,
       coalesce(m.photo,'') AS photo, coalesce(m."serveDirect",false) AS direct
FROM wanted w CROSS JOIN ids
LEFT JOIN LATERAL (
  SELECT * FROM "MenuItem" old
  WHERE lower(trim(old.name)) IN (lower(w.name),lower(w.alias))
  ORDER BY (old.photo LIKE '/api/photo/%') DESC, (old.photo <> '') DESC,
           (lower(trim(old.name))=lower(w.name)) DESC, old.id
  LIMIT 1
) m ON true;
DELETE FROM "MenuItem";
INSERT INTO "MenuItem" (id,name,cat,veg,sort,photo,"serveDirect",price,avail,"updatedAt")
SELECT id,name,cat,veg,pos,photo,direct,0,false,CURRENT_TIMESTAMP FROM printed_menu;
ALTER TABLE "MenuItem" ADD CONSTRAINT menu_priced_before_sale CHECK (NOT avail OR price > 0);
COMMIT;
