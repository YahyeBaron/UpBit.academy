import React from 'react';
import Image from 'next/image';
import { getInstructorsAsync } from '@/lib/db-data';
import {
  GraduationCap,
  BookOpen,
  ArrowRight,
  Github,
  Twitter,
  Linkedin,
} from 'lucide-react';
import { ButtonLink, Label, Panel, Tag } from '@/components/ui';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Instructors & faculty',
  description:
    'Learn from experienced engineers and practitioners who build modern web, backend, and AI systems and lead BitScholar Academy programs.',
};

export default async function InstructorsDirectoryPage() {
  const instructors = await getInstructorsAsync();

  return (
    <div className="min-h-screen bg-page text-white selection:bg-sky selection:text-page flex flex-col font-sans">
      <section className="relative pt-32 sm:pt-36 pb-16 sm:pb-20 overflow-hidden bg-page border-b border-white/10">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <Label className="justify-center">Instructors</Label>

          <h1 className="font-heading text-h1 font-bold text-white">Meet our faculty</h1>

          <p className="text-white/70 text-body max-w-2xl mx-auto">
            Learn from working engineers who build full-stack apps, deploy production systems, and create AI agents every day.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {instructors.length === 0 ? (
          <Panel className="p-16 text-center space-y-4 max-w-md mx-auto">
            <GraduationCap size={40} className="mx-auto text-white/40" aria-hidden />
            <h2 className="font-heading text-h4 font-bold text-white">No instructors listed yet</h2>
            <p className="text-small text-white/70">Instructor profiles appear here once they&apos;re added.</p>
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {instructors.map((instructor) => (
              <Panel
                key={instructor.id}
                as="article"
                className="flex flex-col justify-between space-y-6"
              >
                <div className="space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="relative w-20 h-20 rounded-container overflow-hidden shrink-0 bg-page">
                      <Image
                        src={instructor.avatar || '/assets/pri-next.jpg'}
                        alt={instructor.name}
                        fill
                        className="object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2 className="font-heading text-h4 font-bold text-white truncate">
                        {instructor.name}
                      </h2>
                      <p className="text-small text-white/60 line-clamp-2 mt-0.5">
                        {instructor.title}
                      </p>

                    </div>
                  </div>

                  <p className="text-small text-white/70 line-clamp-3">
                    {instructor.bio}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {(instructor.expertise || []).slice(0, 4).map((skill, idx) => (
                      <Tag key={idx}>{skill}</Tag>
                    ))}
                    {(instructor.expertise || []).length > 4 && (
                      <Tag>+{(instructor.expertise || []).length - 4}</Tag>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 space-y-4">
                  <div className="flex items-center justify-between text-small text-white/70">
                    <div className="flex items-center gap-1.5">
                      <BookOpen size={16} className="text-white/50" aria-hidden />
                      <span className="font-bold text-white">{instructor.courses}</span>
                      <span>{instructor.courses === 1 ? 'course' : 'courses'}</span>
                    </div>

                    <div className="flex items-center gap-3 text-white/60">
                      {instructor.social?.github && instructor.social.github !== '#' && (
                        <a
                          href={instructor.social.github}
                          target="_blank"
                          rel="noreferrer"
                          className="hit-44 hover:text-white transition-colors"
                          aria-label={`${instructor.name} on GitHub`}
                        >
                          <Github size={16} aria-hidden />
                        </a>
                      )}
                      {instructor.social?.twitter && instructor.social.twitter !== '#' && (
                        <a
                          href={instructor.social.twitter}
                          target="_blank"
                          rel="noreferrer"
                          className="hit-44 hover:text-white transition-colors"
                          aria-label={`${instructor.name} on X (Twitter)`}
                        >
                          <Twitter size={16} aria-hidden />
                        </a>
                      )}
                      {instructor.social?.linkedin && instructor.social.linkedin !== '#' && (
                        <a
                          href={instructor.social.linkedin}
                          target="_blank"
                          rel="noreferrer"
                          className="hit-44 hover:text-white transition-colors"
                          aria-label={`${instructor.name} on LinkedIn`}
                        >
                          <Linkedin size={16} aria-hidden />
                        </a>
                      )}
                    </div>
                  </div>

                  <ButtonLink href={`/instructors/${instructor.id}`} variant="secondary" className="w-full">
                    View profile and courses
                    <ArrowRight size={16} aria-hidden />
                  </ButtonLink>
                </div>
              </Panel>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
