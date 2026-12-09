import Image from 'next/image';
import Link from 'next/link';
import DashboardLayout from '@/components/dashboard-layout';
import { Label } from '@/components/ui/marks';
import { getCoursesAsync, getCurrentDbUserAsync } from '@/lib/db-data';
import { getCourseImageUrl } from '@/lib/course-image';
import { courseDuration } from '@/lib/course-stats';
import {
  PlayCircle,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  TrendingUp,
  Search,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function StudentDashboardPage() {
  const dbUser = await getCurrentDbUserAsync();
  const allCourses = await getCoursesAsync();
  const userName = dbUser?.name || 'Student';
  const userEnrollments = dbUser?.enrollments || [];

  const enrolledSlugs = userEnrollments
    .filter((e) => e.paymentStatus === 'COMPLETED')
    .map((e) => e.courseId);
  const enrolledCourses = allCourses.filter((c) => enrolledSlugs.includes(c.slug));
  const hasEnrollments = enrolledCourses.length > 0;

  const paidEnrollments = userEnrollments.filter((e) => e.paymentStatus === 'COMPLETED');
  const completedCount = paidEnrollments.filter((e) => e.progress >= 100).length;
  const inProgressCount = paidEnrollments.filter((e) => e.progress > 0 && e.progress < 100).length;
  const averageProgress = paidEnrollments.length
    ? Math.round(paidEnrollments.reduce((acc, e) => acc + e.progress, 0) / paidEnrollments.length)
    : 0;

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-10">
        {/* 1. Hero / Welcome Banner */}
        <div className="relative rounded-container border-t-4 border-brand-coral bg-brand-navy p-6 sm:p-8 md:p-10 overflow-hidden">
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <Label>{hasEnrollments ? 'Welcome back' : 'Welcome to BitScholar Academy'}</Label>

              <h1 className="font-heading text-h1 font-bold text-white">
                {userName}
              </h1>

              <p className="text-body text-white/75">
                {hasEnrollments ? (
                  <>Pick up where you left off.</>
                ) : (
                  <>You aren&apos;t enrolled in a course yet. Browse the catalog: full-stack development, DevOps and AI engineering.</>
                )}
              </p>
            </div>

            {/* Quick Action CTA */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {hasEnrollments ? (
                <Link
                  href={`/courses/${enrolledCourses[0]?.slug}/learn`}
                  className="is-chamfer inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold text-sm transition-colors"
                >
                  <PlayCircle size={18} />
                  Resume learning
                  <ArrowRight size={16} />
                </Link>
              ) : (
                <Link
                  href="/courses"
                  className="is-chamfer inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold text-sm transition-colors"
                >
                  <BookOpen size={18} />
                  Explore courses
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* 2. Key Metrics Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Enrolled courses', value: enrolledCourses.length, sub: 'Paid and free enrollments', icon: BookOpen, iconColor: 'text-sky' },
            { label: 'In progress', value: inProgressCount, sub: 'Started, not finished', icon: PlayCircle, iconColor: 'text-sky' },
            { label: 'Completed courses', value: completedCount, sub: 'All lessons done', icon: CheckCircle2, iconColor: 'text-sky' },
            { label: 'Average progress', value: `${averageProgress}%`, sub: 'Across your courses', icon: TrendingUp, iconColor: 'text-brand-coral' },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="p-6 rounded-container border border-white/10 bg-panel">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-white/70 font-semibold">{stat.label}</span>
                  <div className={`p-2 rounded-xl bg-page border border-sky/20 ${stat.iconColor}`}>
                    <Icon size={18} />
                  </div>
                </div>
                <div className="font-heading text-h2 font-bold text-white mb-1 tabular-nums">{stat.value}</div>
                <div className="text-small text-white/60">{stat.sub}</div>
              </div>
            );
          })}
        </div>

        {/* 3. Enrolled courses */}
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-h3 font-bold text-white">My courses</h2>
            </div>
            <Link href="/courses" className="text-small text-white/80 hover:text-white font-semibold transition-colors">
              Browse the catalog
            </Link>
          </div>

          {hasEnrollments ? (
            <div className="space-y-4">
              {enrolledCourses.map((course) => {
                const enrollment = userEnrollments.find((e) => e.courseId === course.slug);
                const progressPct = enrollment?.progress || 0;

                return (
                  <div
                    key={course.slug}
                    className="group rounded-container border border-sky/20 bg-panel p-5 backdrop-blur-md hover:border-sky/50 transition-all duration-300"
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                      <div className="relative w-full sm:w-36 aspect-video rounded-xl overflow-hidden bg-page shrink-0">
                        <Image src={getCourseImageUrl(course.image)} alt={course.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-page/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <PlayCircle size={28} className="text-white drop-shadow-md" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 space-y-3 w-full">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-label font-bold uppercase tracking-wider text-sky px-2 py-0.5 rounded bg-sky/15 border border-sky/30">
                              {course.category}
                            </span>
                            <h3 className="text-base font-bold text-white truncate mt-1 group-hover:text-sky transition-colors">
                              {course.title}
                            </h3>
                          </div>
                          {courseDuration(course) && (
                            <span className="text-xs text-white/65 shrink-0">{courseDuration(course)!.label}</span>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-white/65 font-medium font-sans">Course progress</span>
                            <span className="font-bold text-sky">{progressPct}%</span>
                          </div>
                          <div className="h-2 w-full bg-page rounded-full overflow-hidden border border-sky/15">
                            <div
                              className="h-full bg-sky rounded-full transition-all duration-500"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-small text-white/60">{progressPct === 0 ? 'Not started' : progressPct >= 100 ? 'Completed' : 'In progress'}</span>
                          <Link
                            href={`/courses/${course.slug}/learn`}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-coral hover:text-white transition-colors"
                          >
                            {progressPct === 0 ? 'Start learning' : progressPct >= 100 ? 'Review' : 'Continue'}
                            <ArrowRight size={14} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-container border border-dashed border-sky/25 bg-panel p-8 sm:p-10 text-center space-y-4">
              <div className="w-16 h-16 rounded-container bg-sky/15 border border-sky/30 flex items-center justify-center mx-auto text-sky">
                <BookOpen size={32} />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-xl font-bold text-white">No enrolled courses yet</h3>
                <p className="text-xs text-white/70 leading-relaxed">
                  You haven&apos;t enrolled in any courses. Explore our curated tech catalog to start your learning path.
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold text-sm transition-all"
              >
                <Search size={16} />
                Explore courses
              </Link>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
