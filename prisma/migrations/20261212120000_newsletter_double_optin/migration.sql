-- Plan 8 (N-28): newsletter double opt-in. Additive: three nullable columns and a unique index.
-- AlterTable
ALTER TABLE "NewsletterSubscriber" ADD COLUMN     "confirmTokenExpiresAt" TIMESTAMP(3),
ADD COLUMN     "confirmTokenHash" TEXT,
ADD COLUMN     "confirmedAt" TIMESTAMP(3);
-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_confirmTokenHash_key" ON "NewsletterSubscriber"("confirmTokenHash");
