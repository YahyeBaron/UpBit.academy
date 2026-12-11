-- Plan 6.1 (M-2): link an INSTRUCTOR account to its tutor profile. Additive: one nullable column.
ALTER TABLE "User" ADD COLUMN "instructorId" TEXT;

CREATE UNIQUE INDEX "User_instructorId_key" ON "User"("instructorId");

ALTER TABLE "User" ADD CONSTRAINT "User_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "Instructor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
