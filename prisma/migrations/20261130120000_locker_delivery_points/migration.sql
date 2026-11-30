-- Named locker drop-off/collection points are separately approved per courier.
CREATE TABLE "DeliveryLocker" (
 "id" TEXT NOT NULL,
 "cityId" TEXT NOT NULL,
 "courier" TEXT NOT NULL,
 "name" TEXT NOT NULL,
 "address" TEXT NOT NULL,
 "externalCode" TEXT,
 "active" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "DeliveryLocker_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "DeliveryLocker" ADD CONSTRAINT "DeliveryLocker_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "DeliveryLocker_cityId_courier_active_idx" ON "DeliveryLocker"("cityId","courier","active");
