-- Photos, sizes, takeaway QR orders (adds columns/tables only; nothing removed)
ALTER TABLE "MenuItem" ADD COLUMN "photo" TEXT NOT NULL DEFAULT '',
ADD COLUMN "sizes" JSONB;
ALTER TABLE "Order" ADD COLUMN "pickKey" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN "size" TEXT NOT NULL DEFAULT '';
CREATE TABLE "DishPhoto" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DishPhoto_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Order_type_status_idx" ON "Order"("type", "status");

-- Demo photos and sizes for dishes the owner has not renamed (only where the name still matches).
UPDATE "MenuItem" SET "photo" = '/dishes/m1.jpg' WHERE "id" = 'm1' AND "name" = 'Paneer Tikka';
UPDATE "MenuItem" SET "photo" = '/dishes/m2.jpg' WHERE "id" = 'm2' AND "name" = 'Hara Bhara Kebab';
UPDATE "MenuItem" SET "photo" = '/dishes/m3.jpg' WHERE "id" = 'm3' AND "name" = 'Masala Papad';
UPDATE "MenuItem" SET "photo" = '/dishes/m4.jpg' WHERE "id" = 'm4' AND "name" = 'Crispy Corn';
UPDATE "MenuItem" SET "photo" = '/dishes/m5.jpg' WHERE "id" = 'm5' AND "name" = 'Chicken Tikka';
UPDATE "MenuItem" SET "photo" = '/dishes/m6.jpg' WHERE "id" = 'm6' AND "name" = 'Tandoori Chicken (Half)';
UPDATE "MenuItem" SET "photo" = '/dishes/m7.jpg' WHERE "id" = 'm7' AND "name" = 'Fish Amritsari';
UPDATE "MenuItem" SET "photo" = '/dishes/m8.jpg' WHERE "id" = 'm8' AND "name" = 'Chicken 65';
UPDATE "MenuItem" SET "photo" = '/dishes/m9.jpg' WHERE "id" = 'm9' AND "name" = 'Paneer Butter Masala';
UPDATE "MenuItem" SET "photo" = '/dishes/m10.jpg' WHERE "id" = 'm10' AND "name" = 'Dal Makhani';
UPDATE "MenuItem" SET "photo" = '/dishes/m11.jpg' WHERE "id" = 'm11' AND "name" = 'Kadai Paneer';
UPDATE "MenuItem" SET "photo" = '/dishes/m12.jpg' WHERE "id" = 'm12' AND "name" = 'Malai Kofta';
UPDATE "MenuItem" SET "photo" = '/dishes/m13.jpg' WHERE "id" = 'm13' AND "name" = 'Chana Masala';
UPDATE "MenuItem" SET "photo" = '/dishes/m14.jpg' WHERE "id" = 'm14' AND "name" = 'Butter Chicken';
UPDATE "MenuItem" SET "photo" = '/dishes/m15.jpg' WHERE "id" = 'm15' AND "name" = 'Chicken Chettinad';
UPDATE "MenuItem" SET "photo" = '/dishes/m16.jpg' WHERE "id" = 'm16' AND "name" = 'Mutton Rogan Josh';
UPDATE "MenuItem" SET "photo" = '/dishes/m17.jpg' WHERE "id" = 'm17' AND "name" = 'Prawn Malabar Curry';
UPDATE "MenuItem" SET "photo" = '/dishes/m18.jpg' WHERE "id" = 'm18' AND "name" = 'Tandoori Roti';
UPDATE "MenuItem" SET "photo" = '/dishes/m19.jpg' WHERE "id" = 'm19' AND "name" = 'Butter Naan';
UPDATE "MenuItem" SET "photo" = '/dishes/m20.jpg' WHERE "id" = 'm20' AND "name" = 'Garlic Naan';
UPDATE "MenuItem" SET "photo" = '/dishes/m21.jpg' WHERE "id" = 'm21' AND "name" = 'Laccha Paratha';
UPDATE "MenuItem" SET "photo" = '/dishes/m22.jpg' WHERE "id" = 'm22' AND "name" = 'Missi Roti';
UPDATE "MenuItem" SET "photo" = '/dishes/m23.jpg' WHERE "id" = 'm23' AND "name" = 'Cheese Naan';
UPDATE "MenuItem" SET "photo" = '/dishes/m24.jpg' WHERE "id" = 'm24' AND "name" = 'Steamed Rice';
UPDATE "MenuItem" SET "photo" = '/dishes/m25.jpg' WHERE "id" = 'm25' AND "name" = 'Jeera Rice';
UPDATE "MenuItem" SET "photo" = '/dishes/m26.jpg', "sizes" = '[{"n":"Small","p":260},{"n":"Medium","p":350},{"n":"Large","p":440}]'::jsonb WHERE "id" = 'm26' AND "name" = 'Veg Dum Biryani';
UPDATE "MenuItem" SET "photo" = '/dishes/m27.jpg', "sizes" = '[{"n":"Small","p":320},{"n":"Medium","p":430},{"n":"Large","p":540}]'::jsonb WHERE "id" = 'm27' AND "name" = 'Chicken Dum Biryani';
UPDATE "MenuItem" SET "photo" = '/dishes/m28.jpg', "sizes" = '[{"n":"Small","p":390},{"n":"Medium","p":530},{"n":"Large","p":660}]'::jsonb WHERE "id" = 'm28' AND "name" = 'Mutton Biryani';
UPDATE "MenuItem" SET "photo" = '/dishes/m29.jpg', "sizes" = '[{"n":"Small","p":260},{"n":"Medium","p":350},{"n":"Large","p":440}]'::jsonb WHERE "id" = 'm29' AND "name" = 'Egg Biryani';
UPDATE "MenuItem" SET "photo" = '/dishes/m30.jpg' WHERE "id" = 'm30' AND "name" = 'Veg Hakka Noodles';
UPDATE "MenuItem" SET "photo" = '/dishes/m31.jpg' WHERE "id" = 'm31' AND "name" = 'Chilli Paneer';
UPDATE "MenuItem" SET "photo" = '/dishes/m32.jpg' WHERE "id" = 'm32' AND "name" = 'Veg Manchurian';
UPDATE "MenuItem" SET "photo" = '/dishes/m33.jpg' WHERE "id" = 'm33' AND "name" = 'Chicken Fried Rice';
UPDATE "MenuItem" SET "photo" = '/dishes/m34.jpg' WHERE "id" = 'm34' AND "name" = 'Chilli Chicken';
UPDATE "MenuItem" SET "photo" = '/dishes/m35.jpg' WHERE "id" = 'm35' AND "name" = 'Chicken Schezwan Noodles';
UPDATE "MenuItem" SET "photo" = '/dishes/m36.jpg', "sizes" = '[{"n":"Small","p":90},{"n":"Medium","p":120},{"n":"Large","p":150}]'::jsonb WHERE "id" = 'm36' AND "name" = 'Gulab Jamun (2 pc)';
UPDATE "MenuItem" SET "photo" = '/dishes/m37.jpg', "sizes" = '[{"n":"Small","p":120},{"n":"Medium","p":160},{"n":"Large","p":200}]'::jsonb WHERE "id" = 'm37' AND "name" = 'Rasmalai';
UPDATE "MenuItem" SET "photo" = '/dishes/m38.jpg', "sizes" = '[{"n":"Small","p":140},{"n":"Medium","p":190},{"n":"Large","p":240}]'::jsonb WHERE "id" = 'm38' AND "name" = 'Gajar Halwa';
UPDATE "MenuItem" SET "photo" = '/dishes/m39.jpg', "sizes" = '[{"n":"Small","p":160},{"n":"Medium","p":220},{"n":"Large","p":270}]'::jsonb WHERE "id" = 'm39' AND "name" = 'Kulfi Falooda';
UPDATE "MenuItem" SET "photo" = '/dishes/m40.jpg', "sizes" = '[{"n":"Small","p":190},{"n":"Medium","p":260},{"n":"Large","p":320}]'::jsonb WHERE "id" = 'm40' AND "name" = 'Brownie with Ice Cream';
UPDATE "MenuItem" SET "photo" = '/dishes/m41.jpg', "sizes" = '[{"n":"Small","p":50},{"n":"Medium","p":70},{"n":"Large","p":90}]'::jsonb WHERE "id" = 'm41' AND "name" = 'Masala Chai';
UPDATE "MenuItem" SET "photo" = '/dishes/m42.jpg', "sizes" = '[{"n":"Small","p":70},{"n":"Medium","p":90},{"n":"Large","p":120}]'::jsonb WHERE "id" = 'm42' AND "name" = 'Filter Coffee';
UPDATE "MenuItem" SET "photo" = '/dishes/m43.jpg', "sizes" = '[{"n":"Small","p":90},{"n":"Medium","p":120},{"n":"Large","p":150}]'::jsonb WHERE "id" = 'm43' AND "name" = 'Sweet Lassi';
UPDATE "MenuItem" SET "photo" = '/dishes/m44.jpg', "sizes" = '[{"n":"Small","p":110},{"n":"Medium","p":150},{"n":"Large","p":190}]'::jsonb WHERE "id" = 'm44' AND "name" = 'Mango Lassi';
UPDATE "MenuItem" SET "photo" = '/dishes/m45.jpg', "sizes" = '[{"n":"Small","p":80},{"n":"Medium","p":110},{"n":"Large","p":140}]'::jsonb WHERE "id" = 'm45' AND "name" = 'Fresh Lime Soda';
UPDATE "MenuItem" SET "photo" = '/dishes/m46.jpg', "sizes" = '[{"n":"Small","p":140},{"n":"Medium","p":190},{"n":"Large","p":240}]'::jsonb WHERE "id" = 'm46' AND "name" = 'Cold Coffee';
UPDATE "MenuItem" SET "sizes" = '[{"n":"Small","p":30},{"n":"Medium","p":40},{"n":"Large","p":50}]'::jsonb WHERE "id" = 'm47' AND "name" = 'Mineral Water';
UPDATE "MenuItem" SET "sizes" = '[{"n":"Small","p":60},{"n":"Medium","p":80},{"n":"Large","p":100}]'::jsonb WHERE "id" = 'm48' AND "name" = 'Soft Drink';
