import { NextResponse, after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminCourseBySlugAsync } from '@/lib/db-data';
import {
  requireAdminOnly,
  requireCourseManager,
  assertCanManageCourse,
  isAdminManager,
  handleApiError,
} from '@/lib/auth-policy';
import { CourseUpdateSchema } from '@/lib/validation-schemas';
import { getCourseImageUrl } from '@/lib/course-image';
import { prisma } from '@/lib/prisma';
import { syncCourseInSearchIndex } from '@/lib/search/indexer';
import { isCurriculumUnchanged } from '@/lib/courses/curriculum-guard';
import { fillVideoDurations } from '@/lib/courses/lesson-durations';
import {
  CurriculumDeleteConflict,
  CurriculumValidationError,
  syncCurriculum,
  type CurriculumSyncResult,
} from '@/lib/courses/curriculum-sync';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    // Plan 6.1 (M-2): admins any course; instructors only their own.
    const manager = await requireCourseManager();
    if (process.env.DATABASE_URL) await assertCanManageCourse(manager, slug, { allowDeletedForAdmins: true });

    const course = await getAdminCourseBySlugAsync(slug);
    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    return NextResponse.json({ course });
  } catch (error: any) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    // Plan 6.1 (M-2): admins any course; instructors only their own, and they cannot hand it over.
    const manager = await requireCourseManager();
    if (process.env.DATABASE_URL) await assertCanManageCourse(manager, slug, { allowDeletedForAdmins: true });

    const rawBody = await req.json().catch(() => null);
    if (!rawBody) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const parsedData = CourseUpdateSchema.parse(rawBody);
    if (!isAdminManager(manager) && parsedData.instructorId !== undefined && manager.kind === 'staff' && parsedData.instructorId !== manager.instructorId) {
      return NextResponse.json({ error: 'Only an admin can change the course instructor' }, { status: 403 });
    }

    if (process.env.DATABASE_URL) {
      const existing = await prisma.course.findUnique({
        where: { slug },
      });

      if (!existing) {
        return NextResponse.json({ error: 'Course not found' }, { status: 404 });
      }

      // Audit N-1: the curriculum is diffed (lib/courses/curriculum-sync.ts), never
      // deleted and recreated. An unchanged curriculum (the editor always sends
      // it) skips the sync entirely.
      let syncCurriculumNeeded = false;
      if (parsedData.curriculum && Array.isArray(parsedData.curriculum)) {
        const currentSections = await prisma.curriculumSection.findMany({
          where: { courseId: slug },
          orderBy: { order: 'asc' },
          include: { lessons: { orderBy: { order: 'asc' } } },
        });
        // Durations come from the video (read from Mux for new or changed videos), never typed.
        await fillVideoDurations(
          parsedData.curriculum,
          new Map(currentSections.flatMap((s) => s.lessons.map((l) => [l.id, l] as const)))
        );
        syncCurriculumNeeded = !isCurriculumUnchanged(currentSections, parsedData.curriculum);
      }
      let curriculumSync: CurriculumSyncResult | null = null;

      const totalLessons = parsedData.curriculum
        ? parsedData.curriculum.reduce((acc, s) => acc + s.lessons.length, 0)
        : parsedData.totalLessons !== undefined
        ? parsedData.totalLessons
        : undefined;

      let instructorName: string | undefined = undefined;
      if (parsedData.instructorId) {
        const inst = await prisma.instructor.findUnique({
          where: { id: parsedData.instructorId },
          select: { name: true },
        });
        if (inst) {
          instructorName = inst.name;
        }
      }

      let updatedCourse;
      try {
      updatedCourse = await prisma.$transaction(async (tx) => {
        const course = await tx.course.update({
          where: { slug },
          data: {
            title: parsedData.title !== undefined ? parsedData.title : undefined,
            tagline: parsedData.tagline !== undefined ? parsedData.tagline : undefined,
            category: parsedData.category !== undefined ? parsedData.category : undefined,
            level: parsedData.level !== undefined ? parsedData.level : undefined,
            price: parsedData.price !== undefined ? parsedData.price : undefined,
            originalPrice: parsedData.originalPrice !== undefined ? parsedData.originalPrice : undefined,
            description: parsedData.description !== undefined ? parsedData.description : undefined,
            longDescription: parsedData.longDescription !== undefined ? parsedData.longDescription : undefined,
            image: parsedData.image !== undefined ? getCourseImageUrl(parsedData.image) : undefined,
            tags: parsedData.tags !== undefined ? parsedData.tags : undefined,
            duration: parsedData.duration !== undefined ? parsedData.duration : undefined,
            isPublished: parsedData.isPublished !== undefined ? parsedData.isPublished : undefined,
            hasCertificate: parsedData.hasCertificate !== undefined ? parsedData.hasCertificate : undefined,
            totalHours: parsedData.totalHours !== undefined ? parsedData.totalHours : undefined,
            completionCriteria: parsedData.completionCriteria !== undefined ? parsedData.completionCriteria : undefined,
            totalLessons: totalLessons !== undefined ? totalLessons : undefined,
            instructorId: parsedData.instructorId !== undefined ? parsedData.instructorId : undefined,
            ...(instructorName ? { instructors: [instructorName] } : {}),
            isComingSoon: parsedData.isComingSoon !== undefined ? parsedData.isComingSoon : undefined,
            releaseDate: parsedData.releaseDate !== undefined ? parsedData.releaseDate : undefined,
            seriesName: parsedData.seriesName !== undefined ? parsedData.seriesName : undefined,
            seriesOrder: parsedData.seriesOrder !== undefined ? parsedData.seriesOrder : undefined,
            nextCourseSlug: parsedData.nextCourseSlug !== undefined ? parsedData.nextCourseSlug : undefined,
            lastUpdated: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          },
        });

        if (syncCurriculumNeeded && parsedData.curriculum) {
          curriculumSync = await syncCurriculum(tx, slug, parsedData.curriculum, {
            confirmDeleteLessonIds: parsedData.confirmDeleteLessonIds,
          });
        }

        return course;
      }, { maxWait: 15000, timeout: 60000 });
      } catch (err) {
        // Nothing was written: the transaction rolled back.
        if (err instanceof CurriculumDeleteConflict) {
          return NextResponse.json(
            {
              error:
                'Saving would delete lessons that have student data. Confirm the deletion to proceed.',
              code: 'LESSON_DELETE_NEEDS_CONFIRMATION',
              lessons: err.lessons,
            },
            { status: 409 }
          );
        }
        if (err instanceof CurriculumValidationError) {
          return NextResponse.json({ error: err.message }, { status: 400 });
        }
        throw err;
      }

      revalidatePath('/courses');
      revalidatePath(`/courses/${slug}`);
      revalidatePath('/admin/courses');
      revalidatePath(`/admin/courses/${slug}/edit`);
      revalidatePath('/admin');
      // Plan 3.3 (N-4): index the course only while it is public (after the response is sent).
      after(() => syncCourseInSearchIndex(slug));

      const courseDTO = {
        ...updatedCourse,
        price: Number(updatedCourse.price),
        originalPrice: Number(updatedCourse.originalPrice),
        totalHours: Number(updatedCourse.totalHours),
      };

      const savedSections = await prisma.curriculumSection.findMany({
        where: { courseId: slug },
        orderBy: { order: 'asc' },
        include: { lessons: { orderBy: { order: 'asc' } } },
      });
      const curriculum = savedSections.map((sec) => ({
        id: sec.id,
        title: sec.title,
        lessons: sec.lessons.map((les) => ({
          id: les.id,
          title: les.title,
          duration: les.duration,
          type: les.type,
          preview: les.preview,
          muxPlaybackId: les.muxPlaybackId ?? undefined,
        })),
      }));

      return NextResponse.json({
        course: { ...courseDTO, curriculum },
        curriculumSync,
        message: 'Course updated successfully',
      });
    }

    return NextResponse.json({
      message: 'Course changes saved (mock mode)',
      course: { slug, ...parsedData },
    });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// ── Soft Delete Course (Archive) ──────────────────────────────────────────────
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    // Plan 6.1 (M-2): archiving a course is for admins only.
    const authContext = await requireAdminOnly();
    const adminName = authContext.isDatabaseAdmin
      ? authContext.admin?.username || 'ADMIN'
      : authContext.user?.name || 'STAFF';

    if (process.env.DATABASE_URL) {
      await prisma.course.update({
        where: { slug },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: adminName,
          isPublished: false,
        },
      });

      revalidatePath('/courses');
      revalidatePath(`/courses/${slug}`);
      revalidatePath('/admin/courses');
      // Plan 3.3 (N-4): index the course only while it is public (after the response is sent).
      after(() => syncCourseInSearchIndex(slug));
    }

    return NextResponse.json({ message: `Course ${slug} archived successfully (soft-deleted)` });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// ── Restore Archived Course ───────────────────────────────────────────────────
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    await requireAdminOnly();

    const body = await req.json().catch(() => null);
    if (body?.action === 'restore') {
      const publishOnRestore = body.publishOnRestore === true;

      if (process.env.DATABASE_URL) {
        await prisma.course.update({
          where: { slug },
          data: {
            isDeleted: false,
            deletedAt: null,
            deletedBy: null,
            isPublished: publishOnRestore,
          },
        });

        revalidatePath('/courses');
        revalidatePath(`/courses/${slug}`);
        revalidatePath('/admin/courses');
        // Plan 3.3 (N-4): index the course only while it is public (after the response is sent).
        after(() => syncCourseInSearchIndex(slug));
      }
      return NextResponse.json({
        message: `Course ${slug} restored successfully (${publishOnRestore ? 'published' : 'saved as draft'})`,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
