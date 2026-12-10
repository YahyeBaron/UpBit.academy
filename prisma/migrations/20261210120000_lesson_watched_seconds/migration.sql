-- Plan 3.1 (H-1): server-credited watch time per lesson. Additive: one column with a default.
ALTER TABLE "LessonProgress" ADD COLUMN "watchedSeconds" DOUBLE PRECISION NOT NULL DEFAULT 0;
