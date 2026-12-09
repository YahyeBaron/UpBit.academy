'use client';

import { getCourseImageUrl } from '@/lib/course-image';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import VideoWatermark from '@/components/video-watermark';
import {
  Award,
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
  Compass,
  Milestone,
} from 'lucide-react';
import { Button, ButtonLink, Field, Input, Marker, Panel, Tag } from '@/components/ui';
import MuxPlayer from '@mux/mux-player-react';
import { getCourse, getInstructor, Course, Instructor } from '@/lib/data';
import { categoryLabel } from '@/lib/course-categories';
import { courseDuration, courseIncludes, courseLessonCount, formatMonthYear, lessonDurationLabel, priceInfo } from '@/lib/course-stats';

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

  // Only numbers that come from the course's real lessons, prices and timestamps.
  const lessonCount = courseLessonCount(course);
  const duration = courseDuration(course);
  const price = priceInfo(course.price, course.originalPrice);
  const priceLabel = price.isFree ? 'Free' : `$${course.price}`;
  const enrollLabel = price.isFree ? 'Enroll for free' : `Enroll for $${course.price}`;
  const updatedLabel = formatMonthYear(course.updatedAt);
  const includes = courseIncludes(course);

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
    <div className="min-h-screen bg-page text-white selection:bg-sky selection:text-page font-sans">
      {/* Video Modal */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 z-(--z-modal) flex items-center justify-center p-4 bg-black/80" role="dialog" aria-modal="true" aria-label={activeVideoTitle}>
          <div className="relative w-full max-w-4xl rounded-container border border-white/10 bg-panel overflow-hidden shadow-modal space-y-4 p-4 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <Marker />
                <h3 className="text-small font-bold text-white truncate max-w-md">{activeVideoTitle}</h3>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setIsVideoModalOpen(false)}
                className="hit-44 p-2 rounded-control text-white/70 hover:text-white hover:bg-white/5 transition-colors"
              >
                <X size={20} aria-hidden />
              </button>
            </div>

            <div className="relative aspect-video w-full rounded-container bg-page overflow-hidden border border-white/10">
              <VideoWatermark />
              {activePlaybackId ? (
                <MuxPlayer
                  streamType="on-demand"
                  playbackId={activePlaybackId}
                  tokens={previewTokens || undefined}
                  metadata={{ video_title: activeVideoTitle }}
                  accentColor={BRAND.colors.coral}
                  autoPlay
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-page text-center p-6">
                  <PlayCircle size={40} className="text-sky opacity-75" />
                  <p className="text-white font-bold text-base">{activeVideoTitle}</p>
                  <p className="text-xs text-white/65 max-w-sm">
                    Preview video is not currently available for this lesson. Enroll in the course to access all content and resources.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-small text-white/70">Like this preview? Enroll to get all {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}.</p>
              <ButtonLink size="sm" href={`/checkout?course=${course.slug}`}>
                {enrollLabel}
              </ButtonLink>
            </div>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <section className="relative pt-32 sm:pt-36 pb-16 sm:pb-20 overflow-hidden bg-page border-b border-sky/15">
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
                <Link href="/courses" className="hit-44 hover:text-white transition-colors">Courses</Link>
                <span>/</span>
                <span>{categoryLabel(course.category)}</span>
                <span>/</span>
                <span className="text-sky truncate max-w-[200px]">{course.title}</span>
              </div>

              {course.seriesName && (
                <p className="flex flex-wrap items-center gap-2 text-small">
                  <Tag tone="sky">
                    <Compass size={14} aria-hidden />
                    Part of {course.seriesName} · Week {course.seriesOrder ?? 0}
                  </Tag>
                  <Link href="/roadmap" className="hit-44 text-white/70 hover:text-white underline">
                    View the roadmap
                  </Link>
                </p>
              )}

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-heading text-white tracking-tight leading-tight">
                {course.title}
              </h1>

              <p className="text-base sm:text-lg text-white/80 leading-relaxed">
                {course.longDescription}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-sm text-white/80 pt-2">
                {duration && (
                  <div className="flex items-center gap-1.5 text-white/70">
                    <Clock size={16} className="text-sky" />
                    <span>{duration.label} total</span>
                  </div>
                )}

                {course.hasCertificate && (
                  <Tag tone="sky">
                    <Award size={14} aria-hidden />
                    Certificate of completion
                  </Tag>
                )}

                {lessonCount > 0 && (
                  <div className="flex items-center gap-1.5 text-white/70">
                    <BookOpen size={16} className="text-sky" />
                    <span>{lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}</span>
                  </div>
                )}

                {updatedLabel && (
                  <div className="flex items-center gap-1.5 text-white/70">
                    <Globe size={16} className="text-sky" />
                    <span>Updated {updatedLabel}</span>
                  </div>
                )}
              </div>

              {instructor && (
                <div className="flex items-center gap-4 pt-4 border-t border-sky/15">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border border-sky/40">
                    <Image src={instructor.avatar} alt={instructor.name} fill className="object-cover" />
                  </div>
                  <div>
                    <p className="text-xs text-white/60">Created by</p>
                    <Link href={`/instructors/${instructor.id}`} className="font-bold text-white hover:text-sky transition-colors">
                      {instructor.name}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Right Sticky Sidebar */}
            <div className="lg:col-span-1 lg:sticky lg:top-28">
              <Panel className="space-y-6">
                <button
                  type="button"
                  aria-label={`Watch a preview of ${course.title}`}
                  onClick={() => {
                    const firstLessonWithPlayback = course.curriculum.flatMap(s => s.lessons).find(l => l.muxPlaybackId);
                    if (firstLessonWithPlayback) {
                      openPreviewVideo(firstLessonWithPlayback.id, course.title + ' — Preview', firstLessonWithPlayback.muxPlaybackId);
                    } else {
                      openPreviewVideo(undefined, course.title + ' — Preview', '');
                    }
                  }}
                  className="relative block aspect-video w-full rounded-container overflow-hidden bg-page group cursor-pointer border border-white/10 p-0"
                >
                  <Image
                    src={getCourseImageUrl(course.image)}
                    alt={course.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute inset-0 bg-page/45 flex flex-col items-center justify-center gap-2 group-hover:bg-page/60 transition-colors">
                    <span className="w-14 h-14 rounded-full bg-brand-coral flex items-center justify-center text-brand-navy transition-colors group-hover:bg-brand-coral-hover">
                      <PlayCircle size={32} className="ml-0.5" aria-hidden />
                    </span>
                    <span className="text-label font-bold text-white bg-page/80 px-3 py-1 rounded-tag">
                      Watch preview
                    </span>
                  </span>
                </button>

                {isEnrolled ? (
                  <div className="space-y-4">
                    <p className="flex items-center justify-between gap-2 text-small font-bold text-white">
                      <span className="flex items-center gap-2">
                        <CheckCircle size={20} className="text-sky shrink-0" aria-hidden />
                        You&apos;re enrolled in this course
                      </span>
                      <Tag tone="sky">Active</Tag>
                    </p>

                    <ButtonLink href={`/courses/${course.slug}/learn`} className="w-full" icon={<PlayCircle size={20} aria-hidden />}>
                      Continue learning
                    </ButtonLink>
                  </div>
                ) : course.isComingSoon ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Tag tone="sky">Coming soon</Tag>
                      <p className="text-white font-bold text-small">
                        {course.releaseDate ? `Enrollment opens ${course.releaseDate}` : 'Enrollment opens at launch'}
                      </p>
                      <p className="text-white/70 text-small">
                        Lessons open at launch. Join the waitlist and we&apos;ll email you when enrollment opens.
                      </p>
                    </div>

                    {waitlistSuccess ? (
                      <div className="flex items-start gap-3 text-small" role="status">
                        <CheckCircle size={20} className="text-sky shrink-0" aria-hidden />
                        <div>
                          <p className="text-white font-bold">You&apos;re on the waitlist</p>
                          <p className="text-white/70 mt-1">
                            {waitlistMessage || 'We\'ll email you when enrollment opens.'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleJoinWaitlist} className="space-y-3">
                        <Field label="Email address" error={waitlistMessage || undefined}>
                          <Input
                            type="email"
                            required
                            autoComplete="email"
                            value={waitlistEmail}
                            onChange={(e) => setWaitlistEmail(e.target.value)}
                            placeholder="you@example.com"
                          />
                        </Field>

                        <Button type="submit" loading={waitlistLoading} className="w-full">
                          {waitlistLoading ? 'Adding you…' : 'Join the waitlist'}
                        </Button>
                      </form>
                    )}

                    <p className="flex items-center justify-center gap-2 text-small text-white/60">
                      <Lock size={16} aria-hidden />
                      Lessons open at launch
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-baseline justify-between">
                      <div className="flex items-baseline gap-3">
                        <span className="font-heading text-h2 font-bold text-white tabular-nums">{priceLabel}</span>
                        {price.original !== null && (
                          <span className="text-body text-white/50 line-through tabular-nums">${price.original}</span>
                        )}
                      </div>
                      {price.percentOff !== null && <Tag tone="sky">{price.percentOff}% off</Tag>}
                    </div>

                    <div className="space-y-3">
                      <ButtonLink href={`/checkout?course=${course.slug}`} className="w-full">
                        {enrollLabel}
                        <ArrowRight size={16} aria-hidden />
                      </ButtonLink>

                      <ButtonLink href={`/courses/${course.slug}/learn`} variant="secondary" className="w-full" icon={<PlayCircle size={16} aria-hidden />}>
                        Open the course player
                      </ButtonLink>
                    </div>
                  </>
                )}

                {includes.length > 0 && (
                <div className="pt-4 border-t border-white/10 space-y-3 text-small text-white/80">
                  <p className="font-bold text-white">This course includes</p>
                  <ul className="space-y-2">
                    {includes.map((inc, i) => (
                      <li key={i} className="flex items-center gap-3">
                        <Marker />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                )}

                {!price.isFree && (
                  <p className="flex items-center justify-center gap-2 text-small text-white/60 pt-2">
                    <ShieldCheck size={16} aria-hidden />
                    30-day money-back guarantee
                  </p>
                )}
              </Panel>

              {course.seriesName && (
                <Panel compact className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-small font-bold text-white flex items-center gap-2">
                      <Milestone size={16} className="text-sky" aria-hidden />
                      Learning track
                    </span>
                    <Tag tone="sky">Week {course.seriesOrder ?? 1}</Tag>
                  </div>
                  <p className="text-small text-white/70">
                    Part of the <strong>{course.seriesName}</strong> series, from the foundations to production systems.
                  </p>
                  <Link href="/roadmap" className="hit-44 inline-flex items-center gap-1 text-small text-sky hover:text-white font-bold transition-colors">
                    View the 12-month roadmap
                    <ArrowRight size={16} aria-hidden />
                  </Link>
                </Panel>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Body */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        {/* What You'll Learn */}
        <Panel className="sm:p-8 space-y-6">
          <h2 className="font-heading text-h3 font-bold text-white">What you&apos;ll learn</h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
            {course.whatYouLearn.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <Marker className="mt-1.5" />
                <span className="text-small text-white/85">{item}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {(course.hasCertificate || course.completionCriteria) && (
          <Panel className="sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <Award size={24} className="text-sky shrink-0" aria-hidden />
              <div>
                <h3 className="font-heading text-h4 font-bold text-white">Certificate requirements</h3>
                <p className="text-small text-white/60">
                  {course.hasCertificate
                    ? 'Upon satisfying completion requirements, you receive a cryptographically verified digital certificate.'
                    : 'Course completion requirements and milestones.'}
                </p>
              </div>
            </div>

            {course.completionCriteria && (
              <div className="border-l-2 border-brand-coral pl-4 text-small text-white/80">
                <span className="font-bold text-white block mb-1">To earn the certificate:</span>
                {course.completionCriteria}
              </div>
            )}
          </Panel>
        )}

        {/* Course Curriculum Accordion */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-h3 font-bold text-white">Course curriculum</h2>
              <p className="text-small text-white/60 mt-1">Lessons marked &ldquo;Free preview&rdquo; play without enrolling.</p>
            </div>
            <span className="text-small text-white/60 tabular-nums">
              {course.curriculum.length} {course.curriculum.length === 1 ? 'module' : 'modules'} · {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}
            </span>
          </div>

          <div className="space-y-4">
            {course.curriculum.map((section, sIdx) => {
              const isOpen = openSections.includes(sIdx);

              return (
                <div key={sIdx} className="rounded-container border border-white/10 bg-panel overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleSection(sIdx)}
                    className="w-full p-5 bg-panel hover:bg-panel-raised flex items-center justify-between gap-4 transition-colors text-left"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <ChevronDown size={18} className={`text-sky shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      <span className="font-bold text-white text-base">{section.title}</span>
                    </span>
                    <span className="text-small text-white/60 tabular-nums shrink-0">{section.lessons.length} {section.lessons.length === 1 ? 'lesson' : 'lessons'}</span>
                  </button>

                  {isOpen && (
                    <div className="divide-y divide-white/10 border-t border-white/10">
                      {section.lessons.map((lesson) => {
                        const Row = lesson.preview ? 'button' : 'div';
                        return (
                        <Row
                          key={lesson.id}
                          type={lesson.preview ? 'button' : undefined}
                          onClick={
                            lesson.preview
                              ? () => openPreviewVideo(lesson.id, lesson.title, lesson.muxPlaybackId || '')
                              : undefined
                          }
                          className={`w-full text-left p-4 flex items-center justify-between gap-3 transition-colors ${
                            lesson.preview ? 'hover:bg-panel-raised cursor-pointer' : 'hover:bg-page/50'
                          }`}
                        >
                          <span className="flex flex-wrap items-center gap-3 min-w-0">
                            {lesson.preview ? (
                              <PlayCircle size={18} className="text-brand-coral shrink-0" />
                            ) : (
                              <Lock size={18} className="text-white/50 shrink-0" />
                            )}
                            <span className="text-sm text-white/85 font-medium">{lesson.title}</span>
                            {lesson.preview && (
                              <Tag tone="sky">Free preview</Tag>
                            )}
                          </span>
                          <span className="text-small text-white/60 tabular-nums shrink-0">{lessonDurationLabel(lesson)}</span>
                        </Row>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Instructor Bio */}
        {instructor && (
          <Panel className="sm:p-8 flex flex-col md:flex-row items-start gap-6">
            <div className="relative w-24 h-24 rounded-container overflow-hidden shrink-0">
              <Image src={instructor.avatar} alt={instructor.name} fill className="object-cover" />
            </div>

            <div className="space-y-3 flex-1">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-heading text-h4 font-bold text-white">{instructor.name}</h3>
                  <p className="text-small text-white/60">{instructor.title}</p>
                </div>
                <Link
                  href={`/instructors/${instructor.id}`}
                  className="hit-44 text-small text-sky hover:text-white hover:underline font-semibold"
                >
                  View full profile
                </Link>
              </div>

              <p className="text-small text-white/75 leading-relaxed max-w-[60ch]">{instructor.bio}</p>
            </div>
          </Panel>
        )}
      </section>
    </div>
  );
}
