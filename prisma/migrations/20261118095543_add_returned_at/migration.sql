-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "returnedAt" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "orders_returnedAt_idx" ON "orders"("returnedAt");

-- ออร์เดอร์ที่เคยกด "ตีกลับ" ก่อนมีคอลัมน์นี้ (จำได้จากหมายเหตุที่ระบบเขียนไว้) → ใช้เวลาแก้ไขล่าสุดแทน
UPDATE "orders"
SET "returnedAt" = "updatedAt"
WHERE "status" = 'CANCELLED'
  AND "shippedAt" IS NOT NULL
  AND "note" LIKE '%พัสดุตีกลับ (ลูกค้าไม่รับของ)%';
