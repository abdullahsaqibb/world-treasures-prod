CREATE TABLE "InventoryAdjustment" (
 "id" TEXT NOT NULL,
 "variantId" TEXT NOT NULL,
 "actorEmail" TEXT NOT NULL,
 "reason" TEXT NOT NULL,
 "beforeOnHand" INTEGER NOT NULL,
 "afterOnHand" INTEGER NOT NULL,
 "delta" INTEGER NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "InventoryAdjustment_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "InventoryAdjustment" ADD CONSTRAINT "InventoryAdjustment_variantId_fkey"
 FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "InventoryAdjustment_variantId_createdAt_idx" ON "InventoryAdjustment"("variantId","createdAt");
CREATE INDEX "InventoryAdjustment_createdAt_idx" ON "InventoryAdjustment"("createdAt");
