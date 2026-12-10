import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { badRequestResponse, handleApiError, notFoundResponse, requireStaffOrAdmin } from '@/lib/auth-policy';
import { MAX_OVERVIEW_CHARS, normalizeOverviewMarkdown } from '@/lib/courses/lesson-overview';
import { logger } from '@/lib/logger';

/**
 * Staff editor for a lesson's Markdown overview (feature F-1).
 * GET: current overview. PUT { markdown }: save (empty text removes it). DELETE: remove.
 * Admin session, ADMIN or INSTRUCTOR only.
 */
type Ctx = { params: Promise<{ lessonId: string }> };

async function lessonExists(lessonId: string) {
  return Boolean(await prisma.lesson.findUnique({ where: { id: lessonId }, select: { id: true } }));
}

export async function GET(_req: Request, { params }: Ctx) {
  try {
    await requireStaffOrAdmin();
    const { lessonId } = await params;
    if (!(await lessonExists(lessonId))) return notFoundResponse('Lesson not found. Save the course first.');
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
    const staff = await requireStaffOrAdmin();
    const { lessonId } = await params;
    const body = await req.json().catch(() => null);
    if (!body || typeof body.markdown !== 'string') return badRequestResponse('Body must be { markdown: string }');

    const markdown = normalizeOverviewMarkdown(body.markdown);
    if (markdown.length > MAX_OVERVIEW_CHARS) {
      return badRequestResponse(`Overview is too long (${markdown.length} characters; limit ${MAX_OVERVIEW_CHARS})`);
    }
    if (!(await lessonExists(lessonId))) return notFoundResponse('Lesson not found. Save the course first.');

    if (!markdown) {
      await prisma.lessonOverview.deleteMany({ where: { lessonId } });
      return NextResponse.json({ markdown: '', updatedAt: null });
    }

    const saved = await prisma.lessonOverview.upsert({
      where: { lessonId },
      create: { lessonId, markdown, updatedBy: staff.id },
      update: { markdown, updatedBy: staff.id },
      select: { markdown: true, updatedAt: true },
    });
    logger.info('Lesson overview saved', { lessonId, chars: markdown.length, by: staff.id });
    return NextResponse.json(saved);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    await requireStaffOrAdmin();
    const { lessonId } = await params;
    await prisma.lessonOverview.deleteMany({ where: { lessonId } });
    return NextResponse.json({ markdown: '', updatedAt: null });
  } catch (error) {
    return handleApiError(error);
  }
}
