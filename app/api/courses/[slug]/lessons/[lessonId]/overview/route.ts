import { NextResponse } from 'next/server';
import { getCourseViewer } from '@/lib/courses/session-viewer';
import { getLessonOverviewForViewer } from '@/lib/courses/lesson-overview';
import { handleApiError } from '@/lib/auth-policy';

/**
 * GET /api/courses/[slug]/lessons/[lessonId]/overview
 * The lesson's Markdown overview (feature F-1). Same access as the lesson video: staff, students
 * with a completed enrollment, or anyone for a free-preview lesson of a public course.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string; lessonId: string }> }
) {
  try {
    const { slug, lessonId } = await params;
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ markdown: null, updatedAt: null });
    }

    const result = await getLessonOverviewForViewer(slug, lessonId, await getCourseViewer());
    const noStore = { 'Cache-Control': 'private, no-store' };
    if (result.status === 'not_found') {
      return NextResponse.json({ error: 'Lesson not found' }, { status: 404, headers: noStore });
    }
    if (result.status === 'forbidden') {
      return NextResponse.json({ error: 'Enroll in this course to read the lesson overview' }, { status: 403, headers: noStore });
    }
    return NextResponse.json({ markdown: result.markdown, updatedAt: result.updatedAt }, { headers: noStore });
  } catch (error) {
    return handleApiError(error);
  }
}
