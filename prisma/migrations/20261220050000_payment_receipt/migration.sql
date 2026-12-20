-- AlterTable
ALTER TABLE "Payment" ADD COLUMN "discountNote" TEXT;
ALTER TABLE "Payment" ADD COLUMN "receiptNo" INTEGER;
ALTER TABLE "Payment" ADD COLUMN "tendered" INTEGER;

-- Bigyan ng numero ng resibo ang mga dating bayad, ayon sa pagkakasunod
UPDATE "Payment" SET "receiptNo" = (
  SELECT COUNT(*) FROM "Payment" AS p2
  WHERE p2."paidAt" < "Payment"."paidAt" OR (p2."paidAt" = "Payment"."paidAt" AND p2."id" <= "Payment"."id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Payment_receiptNo_key" ON "Payment"("receiptNo");

