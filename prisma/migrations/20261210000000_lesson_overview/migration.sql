-- Feature F-1: lesson overview in Markdown. Additive only: one new table, no changes to existing rows.
CREATE TABLE "LessonOverview" (
    "lessonId" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LessonOverview_pkey" PRIMARY KEY ("lessonId")
);

ALTER TABLE "LessonOverview" ADD CONSTRAINT "LessonOverview_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
