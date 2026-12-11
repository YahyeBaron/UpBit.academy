-- Plan 6.2 (N-24): User.role becomes an enum. Existing values are upper-cased ("student" -> STUDENT,
-- "deleted" -> DELETED). Any value outside the list makes the cast fail and nothing is changed.
CREATE TYPE "Role" AS ENUM ('STUDENT', 'INSTRUCTOR', 'ADMIN', 'DELETED');

ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role" USING (upper("role")::"Role");
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'STUDENT';
