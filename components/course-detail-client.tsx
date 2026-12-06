'use client';

import { getCourseImageUrl } from '@/lib/course-image';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Award,
  Star,
  Clock,
  BookOpen,
  CheckCircle,
  PlayCircle,
  Lock,
  ShieldCheck,
  Globe,
  ArrowRight,
  ChevronDown,
  X,
  Sparkles,
  Rocket,
  Compass,
  Milestone,
} from 'lucide-react';
import MuxPlayer from '@mux/mux-player-react';
import { getCourse, getInstructor, Course, Instructor } from '@/lib/data';

export default function CourseDetailClientPage({
  courseSlug,
  initialCourse,
  initialInstructor,
}: {
  courseSlug: string;
  initialCourse?: Course;
  initialInstructor?: Instructor;
}) {
  const course = initialCourse || getCourse(courseSlug) || getCourse('ultimate-nextjs-guide')!;
  const instructor = initialInstructor || getInstructor(course.instructorId);

  const [isEnrolled, setIsEnrolled] = useState(false);

  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistLoading, setWaitlistLoading] = useState(false);
  const [waitlistSuccess, setWaitlistSuccess] = useState(false);
  const [waitlistMessage, setWaitlistMessage] = useState('');

  useEffect(() => {
    fetch(`/api/enroll?courseId=${course.slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.isEnrolled) setIsEnrolled(true);
      })
      .catch(() => {});
  }, [course.slug]);

  useEffect(() => {
    if (course.isComingSoon) {
      fetch(`/api/courses/${course.slug}/waitlist`)
        .then((r) => r.json())
        .then((data) => {
          if (data.isUserWaitlisted) setWaitlistSuccess(true);
        })
        .catch(() => {});
    }
  }, [course.slug, course.isComingSoon]);

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail || !waitlistEmail.includes('@')) return;
    setWaitlistLoading(true);
    setWaitlistMessage('');
    try {
      const res = await fetch(`/api/courses/${course.slug}/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: waitlistEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to join waitlist');
      setWaitlistSuccess(true);
      setWaitlistMessage(data.message || 'You have successfully joined the priority waitlist!');
    } catch (err: any) {
      setWaitlistMessage(err.message || 'Error joining waitlist');
    } finally {
      setWaitlistLoading(false);
    }
  };

  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [activeVideoTitle, setActiveVideoTitle] = useState('Course Overview & Trailer');
  const [activePlaybackId, setActivePlaybackId] = useState<string>('');
  const [previewTokens, setPreviewTokens] = useState<{ playback?: string; thumbnail?: string; storyboard?: string } | null>(null);

  const openPreviewVideo = async (lessonId: string | undefined, title: string, playbackId?: string) => {
    setActiveVideoTitle(title);
    setActivePlaybackId(playbackId || '');
    setPreviewTokens(null);
    setIsVideoModalOpen(true);

    if (lessonId && playbackId) {
      try {
        const res = await fetch(`/api/courses/${course.slug}/lessons/${lessonId}/playback`);
        if (res.ok) {
          const data = await res.json();
          if (data.playbackConfig?.tokens) {
            setPreviewTokens(data.playbackConfig.tokens);
          } else if (data.playbackConfig?.token) {
            setPreviewTokens({ playback: data.playbackConfig.token });
          }
        }
      } catch {
        // Fallback gracefully
      }
    }
  };

  const [openSections, setOpenSections] = useState<number[]>([0, 1]);

  const toggleSection = (idx: number) => {
    if (openSections.includes(idx)) {
      setOpenSections(openSections.filter((i) => i !== idx));
    } else {
      setOpenSections([...openSections, idx]);
    }
  };

  return (
    <div className="min-h-screen bg-[#050914] text-white selection:bg-[#A8D8FF] selection:text-[#050914] font-sans">
      {/* Video Modal */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050914]/90 backdrop-blur-xl">
          <div className="relative w-full max-w-4xl rounded-3xl border border-[#A8D8FF]/25 bg-[#0A1124] overflow-hidden shadow-2xl space-y-4 p-4 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#A8D8FF]/15 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-2.5 h-2.5 rounded-full bg-[#FF4D5A] animate-pulse shrink-0" />
                <h3 className="text-sm font-bold text-white truncate max-w-md">{activeVideoTitle}</h3>
              </div>
              <button
                onClick={() => setIsVideoModalOpen(false)}
                className="p-2 rounded-full bg-[#050914] hover:bg-[#101B36] text-white/80 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative aspect-video w-full rounded-2xl bg-[#050914] overflow-hidden border border-[#A8D8FF]/20 shadow-2xl">
              {activePlaybackId ? (
                <MuxPlayer
                  streamType="on-demand"
                  playbackId={activePlaybackId}
                  tokens={previewTokens || undefined}
                  metadata={{ video_title: activeVideoTitle }}
                  accentColor="#FF4D5A"
                  autoPlay
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#050914] text-center p-6">
                  <PlayCircle size={40} className="text-[#A8D8FF] opacity-75" />
                  <p className="text-white font-bold text-base">{activeVideoTitle}</p>
                  <p className="text-xs text-white/65 max-w-sm">
                    Preview video is not currently available for this lesson. Enroll in the course to access all content and resources.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-white/70">Like this preview? Enroll now to get access to all {course.totalLessons} lessons!</p>
              <Link
                href={`/checkout?course=${course.slug}`}
                className="px-5 py-2.5 rounded-xl bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-bold text-xs transition-colors"
              >
                Enroll Now — ${course.price}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <section className="relative pt-32 sm:pt-36 pb-16 sm:pb-20 overflow-hidden bg-[#050914] border-b border-[#A8D8FF]/15">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at top left, rgba(168, 216, 255, 0.14), transparent 60%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
            {/* Left 2 Cols */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/65">
                <Link href="/courses" className="hover:text-white transition-colors">Courses</Link>
                <span>/</span>
                <span className="capitalize">{course.category}</span>
                <span>/</span>
                <span className="text-[#A8D8FF] truncate max-w-[200px]">{course.title}</span>
              </div>

              {course.seriesName && (
                <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 text-xs font-bold text-[#A8D8FF]">
                  <Compass size={14} className="text-[#A8D8FF] shrink-0" />
                  <span>Part of {course.seriesName} • Week {course.seriesOrder ?? 0}</span>
                  <Link href="/roadmap" className="text-white hover:text-[#A8D8FF] underline ml-1.5 font-normal">
                    View Track RoadMap →
                  </Link>
                </div>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-space-grotesk text-white tracking-tight leading-tight">
                {course.title}
              </h1>

              <p className="text-base sm:text-lg text-white/80 leading-relaxed">
                {course.longDescription}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-sm text-white/80 pt-2">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF4D5A]/15 border border-[#FF4D5A]/35 text-[#FF4D5A] font-bold">
                  <Star size={16} className="fill-[#FF4D5A]" />
                  <span>{course.rating}</span>
                  <span className="text-white/65 font-normal">({course.reviews} ratings)</span>
                </div>

                <div className="flex items-center gap-1.5 text-white/70">
                  <Clock size={16} className="text-[#A8D8FF]" />
                  <span>{course.totalHours > 0 ? `${course.totalHours} hrs` : course.duration} total</span>
                </div>

                {course.hasCertificate && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 text-[#A8D8FF] font-semibold text-xs">
                    <Award size={14} className="text-[#A8D8FF]" />
                    <span>Verified Certificate Included</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-white/70">
                  <BookOpen size={16} className="text-[#A8D8FF]" />
                  <span>{course.totalLessons} lessons</span>
                </div>

                <div className="flex items-center gap-1.5 text-white/70">
                  <Globe size={16} className="text-[#A8D8FF]" />
                  <span>Updated {course.lastUpdated}</span>
                </div>
              </div>

              {instructor && (
                <div className="flex items-center gap-4 pt-4 border-t border-[#A8D8FF]/15">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[#A8D8FF]/40">
                    <Image src={instructor.avatar} alt={instructor.name} fill className="object-cover" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60">Created by</p>
                    <Link href={`/instructors/${instructor.id}`} className="font-bold text-white hover:text-[#A8D8FF] transition-colors">
                      {instructor.name}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Right Sticky Sidebar */}
            <div className="lg:col-span-1 lg:sticky lg:top-28">
              <div className="rounded-3xl border border-[#A8D8FF]/25 bg-[#0A1124] backdrop-blur-xl p-6 shadow-2xl space-y-6">
                <div
                  onClick={() => {
                    const firstLessonWithPlayback = course.curriculum.flatMap(s => s.lessons).find(l => l.muxPlaybackId);
                    if (firstLessonWithPlayback) {
                      openPreviewVideo(firstLessonWithPlayback.id, course.title + ' — Preview', firstLessonWithPlayback.muxPlaybackId);
                    } else {
                      openPreviewVideo(undefined, course.title + ' — Preview', '');
                    }
                  }}
                  className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#050914] group cursor-pointer border border-[#A8D8FF]/20"
                >
                  <Image
                    src={getCourseImageUrl(course.image)}
                    alt={course.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-[#050914]/45 flex flex-col items-center justify-center gap-2 group-hover:bg-[#050914]/60 transition-colors">
                    <div className="w-14 h-14 rounded-full bg-[#FF4D5A] flex items-center justify-center text-white shadow-xl shadow-[#FF4D5A]/45 group-hover:scale-110 transition-transform">
                      <PlayCircle size={32} className="ml-0.5" />
                    </div>
                    <span className="text-xs font-bold text-white tracking-wider uppercase bg-[#050914]/80 px-3 py-1 rounded-full border border-[#A8D8FF]/30 backdrop-blur-md">
                      Watch Preview
                    </span>
                  </div>
                </div>

                {isEnrolled ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-[#A8D8FF]/15 border border-[#A8D8FF]/35 text-[#A8D8FF] text-xs flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold">
                        <CheckCircle size={18} className="text-[#A8D8FF] shrink-0" />
                        <span>You are enrolled in this course</span>
                      </div>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-white text-[#050914] font-bold shrink-0">Active</span>
                    </div>

                    <Link
                      href={`/courses/${course.slug}/learn`}
                      className="w-full flex items-center justify-center gap-2 py-4 px-6 rounded-2xl bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-black text-base transition-all duration-300 shadow-xl shadow-[#FF4D5A]/25"
                    >
                      <PlayCircle size={20} />
                      Continue Learning
                      <ArrowRight size={18} />
                    </Link>
                  </div>
                ) : course.isComingSoon ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-[#050914] border border-[#A8D8FF]/30 text-white text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#A8D8FF]/15 text-[#A8D8FF] font-bold uppercase text-[10px] tracking-wider border border-[#A8D8FF]/30">
                          <Rocket size={12} /> Coming Soon
                        </span>
                        <span className="text-[11px] font-mono text-[#A8D8FF]">Priority Waitlist</span>
                      </div>
                      <p className="text-white font-bold text-sm">
                        {course.releaseDate ? `Enrollment locked until ${course.releaseDate}` : 'Preparing for release — enrollment locked'}
                      </p>
                      <p className="text-white/70 text-[11px] leading-relaxed">
                        Course materials and interactive player are locked until launch. Join the waitlist below to get early-bird discounts and launch day access.
                      </p>
                    </div>

                    {waitlistSuccess ? (
                      <div className="p-5 rounded-2xl bg-[#A8D8FF]/15 border border-[#A8D8FF]/35 text-center space-y-3">
                        <div className="w-10 h-10 rounded-full bg-[#A8D8FF]/20 text-[#A8D8FF] flex items-center justify-center mx-auto">
                          <CheckCircle size={22} />
                        </div>
                        <div>
                          <h4 className="text-white font-bold text-sm">You&apos;re On The Waitlist!</h4>
                          <p className="text-[#A8D8FF] text-xs mt-1">
                            {waitlistMessage || 'We will notify you with priority early-bird access the moment enrollment opens.'}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[#A8D8FF]/20 text-[11px] font-medium text-white/80 flex items-center justify-center gap-1.5">
                          <Sparkles size={13} className="text-[#A8D8FF]" /> Priority spot confirmed • Early-bird perks locked in
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleJoinWaitlist} className="space-y-3">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-white/80">
                            Enter your email for launch invite &amp; discount
                          </label>
                          <input
                            type="email"
                            required
                            value={waitlistEmail}
                            onChange={(e) => setWaitlistEmail(e.target.value)}
                            placeholder="you@domain.com"
                            className="w-full px-4 py-2.5 rounded-xl bg-[#050914] border border-[#A8D8FF]/25 text-xs text-white placeholder-white/45 focus:outline-none focus:border-[#A8D8FF] transition-colors"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={waitlistLoading}
                          className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-black text-sm transition-all duration-300 shadow-xl shadow-[#FF4D5A]/25 disabled:opacity-50"
                        >
                          {waitlistLoading ? (
                            <span>Adding to list...</span>
                          ) : (
                            <>
                              <Rocket size={16} />
                              Join Priority Waitlist
                              <ArrowRight size={16} />
                            </>
                          )}
                        </button>

                        <p className="text-[11px] text-center text-white/65 flex items-center justify-center gap-1.5">
                          <Sparkles size={12} className="text-[#A8D8FF]" /> Free early-bird discount &amp; launch day notification
                        </p>
                      </form>
                    )}

                    <div className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#A8D8FF]/15 bg-[#050914] text-white/65 font-medium text-xs">
                      <Lock size={13} className="text-[#A8D8FF]/60" />
                      Content &amp; Player Locked in Pre-Launch
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-baseline justify-between">
                      <div className="flex items-baseline gap-3">
                        <span className="text-4xl font-black text-white">${course.price}</span>
                        <span className="text-lg text-white/45 line-through">${course.originalPrice}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#A8D8FF]/15 text-[#A8D8FF] text-xs font-bold border border-[#A8D8FF]/30">
                        70% OFF
                      </span>
                    </div>

                    <div className="space-y-3">
                      <Link
                        href={`/checkout?course=${course.slug}`}
                        className="is-chamfer w-full flex items-center justify-center gap-2 py-4 px-7 bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-bold text-base transition-colors"
                      >
                        Enroll Now — ${course.price}
                        <ArrowRight size={18} />
                      </Link>

                      <Link
                        href={`/courses/${course.slug}/learn`}
                        className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-2xl border border-[#A8D8FF]/25 bg-[#050914] text-white/85 font-semibold text-sm hover:border-[#A8D8FF] hover:text-white transition-colors"
                      >
                        <PlayCircle size={16} className="text-[#A8D8FF]" />
                        Launch Interactive Player
                      </Link>
                    </div>
                  </>
                )}

                <div className="pt-4 border-t border-[#A8D8FF]/15 space-y-3 text-xs text-white/80">
                  <p className="font-bold text-white uppercase tracking-wider text-[11px]">This course includes:</p>
                  {course.includes.map((inc, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <CheckCircle size={14} className="text-[#A8D8FF] shrink-0" />
                      <span>{inc}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-2 text-xs text-white/65 pt-2">
                  <ShieldCheck size={14} className="text-[#A8D8FF]" />
                  <span>30-Day Money-Back Guarantee</span>
                </div>
              </div>

              {course.seriesName && (
                <div className="mt-4 p-5 rounded-3xl border border-[#A8D8FF]/25 bg-[#0A1124] space-y-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#A8D8FF] flex items-center gap-1.5">
                      <Milestone size={14} className="text-[#A8D8FF]" />
                      Learning Track
                    </span>
                    <span className="text-[10px] font-mono text-[#050914] px-2.5 py-0.5 rounded-md bg-[#A8D8FF] font-bold">
                      Week {course.seriesOrder ?? 1}
                    </span>
                  </div>
                  <p className="text-xs text-white/75 leading-relaxed">
                    Part of the <strong>{course.seriesName}</strong> series. Follow the sequential track from foundational concepts to advanced production systems.
                  </p>
                  <Link
                    href="/roadmap"
                    className="inline-flex items-center gap-1 text-xs text-[#A8D8FF] hover:text-white font-bold transition-colors"
                  >
                    <span>View 12-Month Curriculum RoadMap</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Body */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        {/* What You'll Learn */}
        <div className="rounded-3xl border border-[#A8D8FF]/20 bg-[#0A1124] p-6 sm:p-8 backdrop-blur-md space-y-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <CheckCircle className="text-[#A8D8FF]" />
            What You&apos;ll Learn
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {course.whatYouLearn.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-[#050914] border border-[#A8D8FF]/15">
                <CheckCircle size={18} className="text-[#A8D8FF] shrink-0 mt-0.5" />
                <span className="text-sm text-white/85">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {(course.hasCertificate || course.completionCriteria) && (
          <div className="rounded-3xl border border-[#A8D8FF]/20 bg-[#0A1124] p-6 sm:p-8 backdrop-blur-md space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 flex items-center justify-center text-[#A8D8FF] shrink-0">
                <Award size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Accreditation &amp; Completion Requirements</h3>
                <p className="text-xs text-white/65">
                  {course.hasCertificate
                    ? 'Upon satisfying completion requirements, you receive a cryptographically verified digital certificate.'
                    : 'Course completion requirements and milestones.'}
                </p>
              </div>
            </div>

            {course.completionCriteria && (
              <div className="p-4 rounded-2xl bg-[#050914] border border-[#A8D8FF]/15 text-xs text-white/80 leading-relaxed font-sans">
                <span className="font-bold text-white block mb-1">Criteria for Graduation:</span>
                {course.completionCriteria}
              </div>
            )}
          </div>
        )}

        {/* Course Curriculum Accordion */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-white">Course Curriculum</h2>
              <p className="text-xs text-white/65 mt-1">Click any lesson with a preview tag to watch video samples</p>
            </div>
            <span className="text-xs text-[#A8D8FF] font-mono">
              {course.curriculum.length} modules • {course.totalLessons} lessons
            </span>
          </div>

          <div className="space-y-4">
            {course.curriculum.map((section, sIdx) => {
              const isOpen = openSections.includes(sIdx);

              return (
                <div key={sIdx} className="rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] overflow-hidden transition-colors">
                  <button
                    onClick={() => toggleSection(sIdx)}
                    className="w-full p-5 bg-[#0A1124] hover:bg-[#101B36] flex items-center justify-between gap-4 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ChevronDown size={18} className={`text-[#A8D8FF] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      <h3 className="font-bold text-white text-base">{section.title}</h3>
                    </div>
                    <span className="text-xs text-white/65 font-mono shrink-0">{section.lessons.length} lessons</span>
                  </button>

                  {isOpen && (
                    <div className="divide-y divide-[#A8D8FF]/10 border-t border-[#A8D8FF]/15">
                      {section.lessons.map((lesson) => (
                        <div
                          key={lesson.id}
                          onClick={() => {
                            if (lesson.preview) {
                              openPreviewVideo(lesson.id, lesson.title, lesson.muxPlaybackId || '');
                            }
                          }}
                          className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                            lesson.preview ? 'hover:bg-[#101B36] cursor-pointer' : 'hover:bg-[#050914]/50'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-3 min-w-0">
                            {lesson.preview ? (
                              <PlayCircle size={18} className="text-[#FF4D5A] shrink-0" />
                            ) : (
                              <Lock size={18} className="text-white/40 shrink-0" />
                            )}
                            <span className="text-sm text-white/85 font-medium">{lesson.title}</span>
                            {lesson.preview && (
                              <span className="px-2 py-0.5 rounded text-[10px] bg-[#A8D8FF]/15 text-[#A8D8FF] font-bold border border-[#A8D8FF]/30 flex items-center gap-1">
                                <PlayCircle size={10} /> FREE PREVIEW
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-white/55 font-mono shrink-0">{lesson.duration}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Student Reviews */}
        <div className="rounded-3xl border border-[#A8D8FF]/20 bg-[#0A1124] p-6 sm:p-8 backdrop-blur-md space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Star className="text-[#FF4D5A] fill-[#FF4D5A]" />
              Student Reviews ({course.reviews})
            </h2>
            <span className="text-sm font-bold text-[#A8D8FF]">{course.rating} out of 5.0</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { name: 'Michael Chen', role: 'Fullstack Dev @ Stripe', comment: 'The Server Actions and App Router modules in this course saved me weeks of trial and error. Absolutely elite quality.' },
              { name: 'Elena Rostova', role: 'Frontend Engineer', comment: 'Best Next.js 15 course available. Yahye explains production patterns that you cannot find in documentation.' },
            ].map((rev, i) => (
              <div key={i} className="p-5 rounded-2xl bg-[#050914] border border-[#A8D8FF]/15 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-white">{rev.name}</h4>
                    <p className="text-[11px] text-white/60">{rev.role}</p>
                  </div>
                  <div className="flex text-[#FF4D5A] text-xs">★★★★★</div>
                </div>
                <p className="text-xs text-white/75 italic">&quot;{rev.comment}&quot;</p>
              </div>
            ))}
          </div>
        </div>

        {/* Instructor Bio */}
        {instructor && (
          <div className="rounded-3xl border border-[#A8D8FF]/20 bg-[#0A1124] p-6 sm:p-8 flex flex-col md:flex-row items-start gap-6">
            <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-[#A8D8FF]/40 shrink-0">
              <Image src={instructor.avatar} alt={instructor.name} fill className="object-cover" />
            </div>

            <div className="space-y-3 flex-1">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-xl font-bold text-white">{instructor.name}</h3>
                  <p className="text-xs text-[#A8D8FF]">{instructor.title}</p>
                </div>
                <Link
                  href={`/instructors/${instructor.id}`}
                  className="text-xs text-[#A8D8FF] hover:text-white hover:underline font-semibold"
                >
                  View Full Profile →
                </Link>
              </div>

              <p className="text-sm text-white/75 leading-relaxed">{instructor.bio}</p>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-white/65">
                <span>⭐ {instructor.rating} Instructor Rating</span>
                <span>👨‍🎓 {instructor.students.toLocaleString()} Students</span>
                <span>📚 {instructor.courses} Courses</span>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
