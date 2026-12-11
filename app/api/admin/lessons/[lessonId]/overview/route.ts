import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  assertCanManageLesson,
  badRequestResponse,
  handleApiError,
  notFoundResponse,
  requireCourseManager,
} from '@/lib/auth-policy';
import { MAX_OVERVIEW_CHARS, normalizeOverviewMarkdown } from '@/lib/courses/lesson-overview';
import { logger } from '@/lib/logger';

/**
 * Staff editor for a lesson's Markdown overview (feature F-1).
 * GET: current overview. PUT { markdown }: save (empty text removes it). DELETE: remove.
 * Admin-panel login or ADMIN: any lesson. INSTRUCTOR: lessons of their own courses (plan 6.1).
 */
type Ctx = { params: Promise<{ lessonId: string }> };

async function lessonExists(lessonId: string) {
  return Boolean(await prisma.lesson.findUnique({ where: { id: lessonId }, select: { id: true } }));
}

/** Plan 6.1 (M-2): the manager, after checking the lesson exists and its course is theirs to change. */
async function authorize(lessonId: string) {
  const manager = await requireCourseManager();
  if (!(await lessonExists(lessonId))) return { manager, missing: true as const };
  await assertCanManageLesson(manager, lessonId);
  return { manager, missing: false as const };
}

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { lessonId } = await params;
    const { missing } = await authorize(lessonId);
    if (missing) return notFoundResponse('Lesson not found. Save the course first.');
    const overview = await prisma.lessonOverview.findUnique({
      where: { lessonId },
      select: { markdown: true, updatedAt: true },
    });
    return NextResponse.json({ markdown: overview?.markdown ?? '', updatedAt: overview?.updatedAt ?? null });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { lessonId } = await params;
    const { manager, missing } = await authorize(lessonId);
    if (missing) return notFoundResponse('Lesson not found. Save the course first.');
    const body = await req.json().catch(() => null);
    if (!body || typeof body.markdown !== 'string') return badRequestResponse('Body must be { markdown: string }');

    const markdown = normalizeOverviewMarkdown(body.markdown);
    if (markdown.length > MAX_OVERVIEW_CHARS) {
      return badRequestResponse(`Overview is too long (${markdown.length} characters; limit ${MAX_OVERVIEW_CHARS})`);
    }
    if (!markdown) {
      await prisma.lessonOverview.deleteMany({ where: { lessonId } });
      return NextResponse.json({ markdown: '', updatedAt: null });
    }

    const saved = await prisma.lessonOverview.upsert({
      where: { lessonId },
      create: { lessonId, markdown, updatedBy: manager.uploadedBy },
      update: { markdown, updatedBy: manager.uploadedBy },
      select: { markdown: true, updatedAt: true },
    });
    logger.info('Lesson overview saved', { lessonId, chars: markdown.length, by: manager.uploadedBy });
    return NextResponse.json(saved);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { lessonId } = await params;
    const { missing } = await authorize(lessonId);
    if (missing) return notFoundResponse('Lesson not found');
    await prisma.lessonOverview.deleteMany({ where: { lessonId } });
    return NextResponse.json({ markdown: '', updatedAt: null });
  } catch (error) {
    return handleApiError(error);
  }
}
