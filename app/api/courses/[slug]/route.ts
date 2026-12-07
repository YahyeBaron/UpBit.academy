import { NextResponse } from 'next/server';
import { getCourseForViewerAsync } from '@/lib/courses/access';
import { getCourseViewer } from '@/lib/courses/session-viewer';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    // Plan 3.3 (N-4): drafts only for staff and enrolled students (the learn page loads its
    // course here, so unpublishing must not lock students out); deleted courses never.
    const { course, error, isPublic } = await getCourseForViewerAsync(slug, getCourseViewer);
    if (error) {
      return NextResponse.json({ error: 'Failed to fetch course' }, { status: 500 });
    }
    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }
    return NextResponse.json(
      { course },
      isPublic ? undefined : { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error: any) {
    console.error('Error fetching public course:', error);
    return NextResponse.json({ error: 'Failed to fetch course' }, { status: 500 });
  }
}
