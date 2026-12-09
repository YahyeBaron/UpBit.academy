import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getInstructorsAsync } from '@/lib/db-data';
import {
  GraduationCap,
  Star,
  BookOpen,
  Users,
  ArrowRight,
  Github,
  Twitter,
  Linkedin,
  Sparkles,
} from 'lucide-react';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Instructors & Faculty',
  description:
    'Learn from experienced engineers and practitioners who build modern web, backend, and AI systems and lead BitScholar Academy programs.',
};

export default async function InstructorsDirectoryPage() {
  const instructors = await getInstructorsAsync();

  return (
    <div className="min-h-screen bg-page text-white selection:bg-ice selection:text-page flex flex-col font-sans">
      <section className="relative pt-32 sm:pt-36 pb-16 sm:pb-20 overflow-hidden bg-page border-b border-ice/15">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at top, rgba(168, 216, 255, 0.16), transparent 70%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ice/15 border border-ice/30 text-ice text-xs font-bold uppercase tracking-wider">
            <Sparkles size={13} className="text-brand-coral" />
            World-Class Mentors &amp; AI Practitioners
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold font-heading text-white tracking-tight">
            Meet Our <span className="text-ice">Faculty</span>
          </h1>

          <p className="text-white/70 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Learn from working engineers who build full-stack apps, deploy production systems, and create AI agents every day.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {instructors.length === 0 ? (
          <div className="p-16 rounded-3xl border border-ice/20 bg-panel text-center space-y-4 max-w-md mx-auto">
            <GraduationCap size={44} className="mx-auto text-ice/60" />
            <h2 className="text-lg font-bold text-white">No instructors listed yet</h2>
            <p className="text-xs text-white/70">
              Instructor profiles will appear here once registered in the admin portal.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {instructors.map((instructor) => (
              <div
                key={instructor.id}
                className="rounded-3xl border border-ice/20 bg-panel hover:border-ice/50 transition-all duration-300 p-6 flex flex-col justify-between space-y-6 shadow-2xl group relative overflow-hidden"
              >
                <div className="space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-ice/30 shrink-0 bg-page shadow-xl group-hover:border-ice transition-colors">
                      <Image
                        src={instructor.avatar || '/assets/pri-next.jpg'}
                        alt={instructor.name}
                        fill
                        className="object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2 className="font-extrabold text-white text-lg group-hover:text-ice transition-colors truncate">
                        {instructor.name}
                      </h2>
                      <p className="text-xs text-ice font-semibold line-clamp-2 mt-0.5">
                        {instructor.title}
                      </p>

                      <div className="flex items-center gap-1.5 mt-2">
                        <Star size={13} className="text-brand-coral fill-brand-coral" />
                        <span className="text-xs font-bold text-white">{instructor.rating || 5.0}</span>
                        <span className="text-[11px] text-white/60">
                          ({(instructor.reviews || 0).toLocaleString()} reviews)
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-white/70 line-clamp-3 leading-relaxed">
                    {instructor.bio}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {(instructor.expertise || []).slice(0, 4).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-page border border-ice/20 text-[11px] text-white/85 font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                    {(instructor.expertise || []).length > 4 && (
                      <span className="px-2 py-1 rounded-lg bg-page text-[10px] text-ice/70 font-mono">
                        +{(instructor.expertise || []).length - 4}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-ice/15 space-y-4">
                  <div className="flex items-center justify-between text-xs text-white/70">
                    <div className="flex items-center gap-1.5">
                      <BookOpen size={13} className="text-ice" />
                      <span className="font-bold text-white font-mono">{instructor.courses || 0}</span>
                      <span>courses</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Users size={13} className="text-ice" />
                      <span className="font-bold text-white font-mono">
                        {(instructor.students || 0).toLocaleString()}
                      </span>
                      <span>students</span>
                    </div>

                    <div className="flex items-center gap-2 text-white/60">
                      {instructor.social?.github && instructor.social.github !== '#' && (
                        <a
                          href={instructor.social.github}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-white transition-colors"
                          title="GitHub"
                        >
                          <Github size={13} />
                        </a>
                      )}
                      {instructor.social?.twitter && instructor.social.twitter !== '#' && (
                        <a
                          href={instructor.social.twitter}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-ice transition-colors"
                          title="Twitter"
                        >
                          <Twitter size={13} />
                        </a>
                      )}
                      {instructor.social?.linkedin && instructor.social.linkedin !== '#' && (
                        <a
                          href={instructor.social.linkedin}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-ice transition-colors"
                          title="LinkedIn"
                        >
                          <Linkedin size={13} />
                        </a>
                      )}
                    </div>
                  </div>

                  <Link
                    href={`/instructors/${instructor.id}`}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-brand-navy text-xs font-bold shadow-lg shadow-brand-coral/20 transition-all group/btn"
                  >
                    <span>View profile &amp; courses</span>
                    <ArrowRight size={14} className="group-hover/btn:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
