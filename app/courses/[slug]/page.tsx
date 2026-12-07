import { notFound } from 'next/navigation';
import CourseDetailClientPage from '@/components/course-detail-client';
import { getCourseForViewerAsync } from '@/lib/courses/access';
import { getCourseViewer } from '@/lib/courses/session-viewer';
import { unstable_noStore as noStore } from 'next/cache';
import Navbar from '@/components/navbar';
import Footer from '@/components/footer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  noStore();
  const { slug } = await params;
  // Plan 3.3 (N-4): drafts only for staff and enrolled students; deleted courses never.
  const { course: initialCourse, instructor: initialInstructor, error } = await getCourseForViewerAsync(slug, getCourseViewer);
  if (!initialCourse && !error) notFound();

  return (
    <>
      <Navbar />
      <main className="flex-1">
        <CourseDetailClientPage
          courseSlug={slug}
          initialCourse={initialCourse}
          initialInstructor={initialInstructor}
        />
      </main>
      <Footer />
    </>
  );
}
