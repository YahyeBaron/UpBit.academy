-- Plan 7 (N-16): orders, promo usages and enrollments outlive a user's deletion (users are
-- anonymized instead); deleting a user row that still has them is refused (RESTRICT).
ALTER TABLE "Enrollment" DROP CONSTRAINT "Enrollment_userId_fkey";
ALTER TABLE "CheckoutOrder" DROP CONSTRAINT "CheckoutOrder_userId_fkey";
ALTER TABLE "PromoCodeUsage" DROP CONSTRAINT "PromoCodeUsage_userId_fkey";

ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CheckoutOrder" ADD CONSTRAINT "CheckoutOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PromoCodeUsage" ADD CONSTRAINT "PromoCodeUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Plan 7 (L-4): promo code money fields as exact decimals (live values are whole cents already).
ALTER TABLE "PromoCode"
  ALTER COLUMN "discountAmount" SET DATA TYPE DECIMAL(10,2) USING round("discountAmount"::numeric, 2),
  ALTER COLUMN "minOrderAmount" SET DATA TYPE DECIMAL(10,2) USING round("minOrderAmount"::numeric, 2),
  ALTER COLUMN "maxDiscountAmount" SET DATA TYPE DECIMAL(10,2) USING round("maxDiscountAmount"::numeric, 2);
