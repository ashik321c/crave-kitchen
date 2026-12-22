-- Keep existing bills and active kitchen tickets intact.
ALTER TABLE "MenuItem" ADD COLUMN "serveDirect" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "OrderItem" ADD COLUMN "serveDirect" BOOLEAN NOT NULL DEFAULT false;
UPDATE "MenuItem" SET "serveDirect" = true, "updatedAt" = CURRENT_TIMESTAMP
WHERE lower(trim(name)) = 'mineral water';
