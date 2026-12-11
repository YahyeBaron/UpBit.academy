import { createUploadthing, type FileRouter } from 'uploadthing/next';
import { UploadThingError } from 'uploadthing/server';
import { auth } from '@clerk/nextjs/server';
import { getCurrentDbUserAsync } from '@/lib/db-data';
import { prisma } from '@/lib/prisma';
import { AuthError, assertCanManageCourse, requireCourseManager, validateLessonRelationship } from '@/lib/auth-policy';

const f = createUploadthing();

// ─────────────────────────────────────────────
// BitScholar Academy UploadThing File Router
// ─────────────────────────────────────────────
export const ourFileRouter = {
  // Profile avatar uploader — any authenticated user
  avatarUploader: f({ image: { maxFileSize: '4MB', maxFileCount: 1 } })
    .middleware(async () => {
      const { userId } = await auth();
      if (!userId) throw new Error('Unauthorized');
      const dbUser = await getCurrentDbUserAsync();
      if (!dbUser) throw new Error('User record not found');
      return { dbUserId: dbUser.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Update user avatar in Neon DB
      await prisma.user.update({
        where: { id: metadata.dbUserId },
        data: { avatar: file.ufsUrl ?? file.url },
      });

      // Store the upload record
      await prisma.uploadedFile.create({
        data: {
          userId: metadata.dbUserId,
          uploadedBy: metadata.dbUserId,
          key: file.key,
          url: file.ufsUrl ?? file.url,
          name: file.name,
          size: file.size,
          type: 'image/*',
        },
      });

      return { uploadedBy: metadata.dbUserId, url: file.ufsUrl ?? file.url };
    }),

  // Course resource and cover image uploader: staff only (admin session, ADMIN or INSTRUCTOR).
  // Students can open and download resources but never upload them. No video types: lesson
  // videos are streamed from Mux and are never offered as downloads.
  courseResourceUploader: f({
    pdf: { maxFileSize: '32MB', maxFileCount: 5 },
    'application/zip': { maxFileSize: '32MB', maxFileCount: 5 },
    text: { maxFileSize: '4MB', maxFileCount: 5 },
    image: { maxFileSize: '8MB', maxFileCount: 5 },
  })
    .middleware(async ({ req }) => {
      // Optional course/lesson context from request headers; the lesson must belong to the course.
      const courseId = req.headers.get('x-course-id') || undefined;
      const lessonId = req.headers.get('x-lesson-id') || undefined;
      if (lessonId && !courseId) {
        throw new UploadThingError({ code: 'BAD_REQUEST', message: 'A lesson resource needs its course' });
      }

      // Plan 3.5: an admin-panel login works on its own; staff may only upload to courses they manage.
      let manager;
      try {
        manager = await requireCourseManager();
        if (courseId) await assertCanManageCourse(manager, courseId);
      } catch (err) {
        if (err instanceof AuthError) {
          throw new UploadThingError({ code: err.statusCode === 404 ? 'BAD_REQUEST' : 'FORBIDDEN', message: err.message });
        }
        throw err;
      }
      if (courseId && lessonId) {
        try {
          await validateLessonRelationship(courseId, lessonId);
        } catch {
          throw new UploadThingError({ code: 'BAD_REQUEST', message: 'Lesson does not belong to this course' });
        }
      }

      return { userId: manager.userId, uploadedBy: manager.uploadedBy, courseId, lessonId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Resolve lessonId — it must exist in DB if provided
      let resolvedLessonId: string | undefined = metadata.lessonId;
      if (resolvedLessonId) {
        const lessonExists = await prisma.lesson.findUnique({
          where: { id: resolvedLessonId },
          select: { id: true },
        });
        if (!lessonExists) resolvedLessonId = undefined;
      }

      await prisma.uploadedFile.create({
        data: {
          userId: metadata.userId,
          uploadedBy: metadata.uploadedBy,
          key: file.key,
          url: file.ufsUrl ?? file.url,
          name: file.name,
          size: file.size,
          type: file.type ?? 'application/octet-stream',
          courseId: metadata.courseId ?? undefined,
          lessonId: resolvedLessonId ?? undefined,
        },
      });

      return {
        uploadedBy: metadata.uploadedBy,
        url: file.ufsUrl ?? file.url,
        name: file.name,
      };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
