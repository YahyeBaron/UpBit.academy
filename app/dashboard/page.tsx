import Image from 'next/image';
import Link from 'next/link';
import DashboardLayout from '@/components/dashboard-layout';
import { getCoursesAsync, getCurrentDbUserAsync } from '@/lib/db-data';
import { getCourseImageUrl } from '@/lib/course-image';
import { courseDuration } from '@/lib/course-stats';
import {
  PlayCircle,
  Award,
  Flame,
  ArrowRight,
  CheckCircle2,
  Trophy,
  Calendar,
  BookOpen,
  TrendingUp,
  Sparkles,
  Search,
  Check,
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

  const streak = hasEnrollments ? 3 : 1;
  const totalXP = userEnrollments.reduce((acc, e) => acc + (e.progress * 10), hasEnrollments ? 350 : 50);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-10">
        {/* 1. Hero / Welcome Banner */}
        <div className="relative rounded-3xl border border-ice/20 bg-panel p-6 sm:p-8 md:p-10 overflow-hidden shadow-2xl">
          <div
            className="absolute right-0 top-0 bottom-0 w-1/2 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at top right, rgba(168, 216, 255, 0.16), transparent 70%)' }}
          />
          <div className="absolute -left-10 -bottom-10 w-64 h-64 bg-ice/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-ice/15 text-ice border border-ice/30 flex items-center gap-1.5 font-heading">
                  <Sparkles size={13} className="text-ice" />
                  {hasEnrollments ? 'Welcome back!' : 'Welcome to BitScholar Academy!'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-white border border-white/20">
                  Student Member
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-heading text-white tracking-tight">
                {userName}
              </h1>

              <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                {hasEnrollments ? (
                  <>You are on a <strong className="text-brand-coral font-bold">{streak}-day learning streak</strong>! Complete today&apos;s lesson to maintain your momentum.</>
                ) : (
                  <>Start your learning journey today! Explore our courses in full-stack development, DevOps, and AI engineering.</>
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
            { label: 'Enrolled Courses', value: enrolledCourses.length, sub: hasEnrollments ? `${enrolledCourses.length} Active` : '0 Enrolled', icon: BookOpen, iconColor: 'text-ice' },
            { label: 'Completed Courses', value: userEnrollments.filter(e => e.progress === 100).length, sub: '0 Certificates', icon: CheckCircle2, iconColor: 'text-ice' },
            { label: 'Learning Streak', value: `${streak} Day${streak > 1 ? 's' : ''}`, sub: 'Daily active student', icon: Flame, iconColor: 'text-brand-coral' },
            { label: 'Total Experience XP', value: `${totalXP} XP`, sub: '+50 XP for joining', icon: Trophy, iconColor: 'text-ice' },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="p-6 rounded-2xl border border-ice/20 bg-panel backdrop-blur-md relative overflow-hidden group hover:border-ice/45 transition-all">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-white/70 font-semibold">{stat.label}</span>
                  <div className={`p-2 rounded-xl bg-page border border-ice/20 ${stat.iconColor}`}>
                    <Icon size={18} />
                  </div>
                </div>
                <div className="text-3xl font-black text-white mb-1">{stat.value}</div>
                <div className="text-[11px] text-ice/75">{stat.sub}</div>
              </div>
            );
          })}
        </div>

        {/* 3. Main Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">My enrolled courses</h2>
                  <p className="text-xs text-white/65">Manage your active learning modules</p>
                </div>
                <Link href="/courses" className="text-xs text-ice hover:text-white font-semibold transition-colors">
                  Browse Catalog →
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
                        className="group rounded-2xl border border-ice/20 bg-panel p-5 backdrop-blur-md hover:border-ice/50 transition-all duration-300 shadow-lg"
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
                                <span className="text-[10px] font-bold uppercase tracking-wider text-ice px-2 py-0.5 rounded bg-ice/15 border border-ice/30">
                                  {course.category}
                                </span>
                                <h3 className="text-base font-bold text-white truncate mt-1 group-hover:text-ice transition-colors">
                                  {course.title}
                                </h3>
                              </div>
                              {courseDuration(course) && (
                                <span className="text-xs text-white/65 shrink-0">{courseDuration(course)!.label}</span>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-white/65 font-medium font-sans">Course Progress</span>
                                <span className="font-bold text-ice">{progressPct}%</span>
                              </div>
                              <div className="h-2 w-full bg-page rounded-full overflow-hidden border border-ice/15">
                                <div
                                  className="h-full bg-ice rounded-full transition-all duration-500"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[11px] text-white/60">Lesson 1 • Introduction</span>
                              <Link
                                href={`/courses/${course.slug}/learn`}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-coral hover:text-white transition-colors"
                              >
                                Start learning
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
                <div className="rounded-3xl border border-dashed border-ice/25 bg-panel p-8 sm:p-10 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-ice/15 border border-ice/30 flex items-center justify-center mx-auto text-ice">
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
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold text-sm transition-all shadow-lg shadow-brand-coral/25"
                  >
                    <Search size={16} />
                    Explore courses
                  </Link>
                </div>
              )}
            </div>

            {/* Featured Course Recommendation */}
            <div className="rounded-2xl border border-ice/20 bg-panel p-6 backdrop-blur-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-ice tracking-wider">Recommended Starter Course</span>
                  <h3 className="text-lg font-bold text-white">The Ultimate Next.js 15 Guide</h3>
                  <p className="text-xs text-white/70">Master Server Components, App Router, Dynamic Data Fetching, and Prisma.</p>
                </div>
                <Link
                  href="/courses/ultimate-nextjs-guide"
                  className="px-4 py-2.5 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-brand-navy text-xs font-bold transition-colors shrink-0 text-center shadow-md shadow-brand-coral/25"
                >
                  View details
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-8">
            {/* Weekly Target Widget */}
            <div className="rounded-2xl border border-ice/20 bg-panel p-6 backdrop-blur-md space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <TrendingUp size={18} className="text-ice" />
                  Weekly target
                </h3>
                <span className="text-xs font-semibold text-white/70">{hasEnrollments ? '2 / 7 Hours' : '0 / 7 Hours'}</span>
              </div>

              <div className="h-3 w-full bg-page rounded-full overflow-hidden border border-ice/15">
                <div className={`h-full bg-ice ${hasEnrollments ? 'w-[30%]' : 'w-[10%]'}`} />
              </div>

              <div className="flex justify-between items-center pt-2">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
                  <div key={i} className="flex flex-col items-center gap-1.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                      i === 0 ? 'bg-ice/20 text-ice border border-ice/50' : 'bg-page text-white/50 border border-ice/10'
                    }`}>
                      {i === 0 ? <Check size={12} strokeWidth={3} /> : day}
                    </div>
                    <span className="text-[10px] text-white/55">{day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Office Hours */}
            <div className="rounded-2xl border border-ice/20 bg-panel p-6 backdrop-blur-md space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calendar size={18} className="text-ice" />
                Live office hours
              </h3>

              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-page border border-ice/15 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-white">Next.js 15 Q&amp;A Session</span>
                    <span className="text-[10px] text-page font-bold bg-ice px-2 py-0.5 rounded shrink-0">Tomorrow, 6 PM</span>
                  </div>
                  <p className="text-[11px] text-white/65">Hosted by Yahye Baron • Live Code Review</p>
                </div>
              </div>
            </div>

            {/* Achievements Showcase */}
            <div className="rounded-2xl border border-ice/20 bg-panel p-6 backdrop-blur-md space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Award size={18} className="text-ice" />
                  Achievements
                </h3>
                <span className="text-xs text-ice font-bold">1 Unlocked</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl border border-ice/40 bg-ice/15 text-center">
                  <div className="text-2xl mb-1">🎉</div>
                  <div className="text-[10px] font-bold text-white truncate">Joined EST</div>
                </div>
                <div className="p-3 rounded-xl border border-ice/10 bg-page text-center opacity-50">
                  <div className="text-2xl mb-1">🎯</div>
                  <div className="text-[10px] font-bold text-white/70 truncate">First Lesson</div>
                </div>
                <div className="p-3 rounded-xl border border-ice/10 bg-page text-center opacity-50">
                  <div className="text-2xl mb-1">🔥</div>
                  <div className="text-[10px] font-bold text-white/70 truncate">7-Day Streak</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
