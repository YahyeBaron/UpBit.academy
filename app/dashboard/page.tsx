import Link from 'next/link';
import { ArrowRight, PlayCircle } from 'lucide-react';
import DashboardLayout from '@/components/dashboard-layout';
import { CourseThumbnail } from '@/components/course-thumbnail';
import { Block, ButtonLink, Label, Panel, ProgressSquares } from '@/components/ui';
import { getCurrentDbUserAsync, getEnrolledCoursesAsync } from '@/lib/db-data';
import { courseDuration, courseLessonCount } from '@/lib/course-stats';
import { pickNextUp } from '@/lib/dashboard/next-up';

export const dynamic = 'force-dynamic';

/**
 * Student dashboard (UI plan 5.4): a "Next up" block, then a plain list of the student's
 * courses. Every number comes from the student's own enrollments; no stat tiles.
 */
export default async function StudentDashboardPage() {
  const dbUser = await getCurrentDbUserAsync();
  const userName = dbUser?.name || 'Student';
  const enrollments = (dbUser?.enrollments || []).filter((e) => e.paymentStatus === 'COMPLETED');
  // Plan 8 (FU-9, N-21): load by enrollment, so a course unpublished after purchase stays listed.
  const allCourses = await getEnrolledCoursesAsync(enrollments.map((e) => e.courseId));

  const courseBySlug = new Map(allCourses.map((c) => [c.slug, c]));
  const myCourses = enrollments
    .map((e) => ({ enrollment: e, course: courseBySlug.get(e.courseId) }))
    .filter((x): x is { enrollment: (typeof enrollments)[number]; course: NonNullable<typeof x.course> } => Boolean(x.course));

  const nextUpEnrollment = pickNextUp(enrollments, myCourses.map((m) => m.course.slug));
  const nextUp = nextUpEnrollment ? courseBySlug.get(nextUpEnrollment.courseId) : undefined;
  const rest = myCourses.filter((m) => m.course.slug !== nextUp?.slug);

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-12">
        <header className="space-y-3">
          <Label>Dashboard</Label>
          <h1 className="font-heading text-h1 font-bold text-white">Welcome back, {userName}</h1>
        </header>

        {nextUp && nextUpEnrollment ? (
          <Block className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_16rem] gap-6 md:gap-10 items-center">
            <div className="space-y-5 min-w-0">
              <Label as="div">Next up</Label>
              <h2 className="font-heading text-h2 font-bold text-white">{nextUp.title}</h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <ProgressSquares progress={nextUpEnrollment.progress} />
                <span className="text-small text-white/70 tabular-nums">{nextUpEnrollment.progress}% complete</span>
              </div>
              <ButtonLink href={`/courses/${nextUp.slug}/learn`} icon={<PlayCircle size={20} aria-hidden />}>
                {nextUpEnrollment.progress > 0 ? 'Resume' : 'Start the course'}
              </ButtonLink>
            </div>
            <div className="relative aspect-video w-full rounded-container overflow-hidden bg-page">
              <CourseThumbnail course={nextUp} sizes="256px" />
            </div>
          </Block>
        ) : myCourses.length === 0 ? (
          <Panel className="space-y-4">
            <h2 className="font-heading text-h3 font-bold text-white">You aren&apos;t enrolled in a course yet</h2>
            <p className="text-body text-white/70 max-w-reading">
              The catalog lists every course in order, with its lesson count and video time.
            </p>
            <ButtonLink href="/courses">
              Browse the courses
              <ArrowRight size={16} aria-hidden />
            </ButtonLink>
          </Panel>
        ) : null}

        {(nextUp ? rest : myCourses).length > 0 && (
          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-3">
              <h2 className="font-heading text-h3 font-bold text-white">{nextUp ? 'Your other courses' : 'Your courses'}</h2>
              <Link href="/courses" className="hit-44 text-small text-white/80 hover:text-white font-semibold">
                Browse the catalog
              </Link>
            </div>
            <ul>
              {(nextUp ? rest : myCourses).map(({ course, enrollment }) => {
                const lessons = courseLessonCount(course);
                const duration = courseDuration(course);
                const done = enrollment.progress >= 100;
                return (
                  <li key={course.slug} className="flex flex-col sm:flex-row sm:items-center gap-4 py-4 border-b border-white/10">
                    <div className="relative w-full sm:w-36 aspect-video rounded-container overflow-hidden bg-page shrink-0">
                      <CourseThumbnail course={course} sizes="144px" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <h3 className="font-heading text-h4 font-bold text-white">{course.title}</h3>
                      <p className="text-small text-white/60 tabular-nums">
                        {[lessons ? `${lessons} lesson${lessons === 1 ? '' : 's'}` : null, duration?.label ?? null]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      <div className="flex items-center gap-3">
                        <ProgressSquares progress={enrollment.progress} />
                        <span className="text-small text-white/60 tabular-nums">
                          {done ? 'Completed' : `${enrollment.progress}%`}
                        </span>
                      </div>
                    </div>
                    <ButtonLink href={`/courses/${course.slug}/learn`} variant="secondary" size="sm" className="shrink-0">
                      {done ? 'Review' : enrollment.progress > 0 ? 'Continue' : 'Start'}
                    </ButtonLink>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
