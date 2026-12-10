import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Github, Linkedin, Twitter } from 'lucide-react';
import { getCoursesAsync, getInstructorsAsync } from '@/lib/db-data';
import { firstSentences } from '@/lib/text';
import { Label, Panel } from '@/components/ui';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Instructors & faculty',
  description:
    'Learn from experienced engineers and practitioners who build modern web, backend, and AI systems and lead BitScholar Academy programs.',
};

export default async function InstructorsDirectoryPage() {
  const [instructors, courses] = await Promise.all([getInstructorsAsync(), getCoursesAsync()]);
  const coursesBy = (id: string) => courses.filter((c) => c.instructorId === id);

  return (
    <div className="min-h-screen bg-page text-white selection:bg-sky selection:text-page flex flex-col font-sans">
      <section className="pt-32 sm:pt-36 pb-12 sm:pb-16 bg-page border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <Label>Instructors</Label>
          <h1 className="font-heading text-h1 font-bold text-white max-w-4xl">The people who teach the courses.</h1>
          <p className="text-white/70 text-body max-w-reading">
            Working engineers who build full-stack apps, run production systems and write AI agents.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {instructors.length === 0 ? (
          <Panel className="p-16 text-center space-y-2 max-w-md mx-auto">
            <h2 className="font-heading text-h4 font-bold text-white">No instructors listed yet</h2>
            <p className="text-small text-white/70">Instructor profiles appear here once they&apos;re added.</p>
          </Panel>
        ) : (
          <ol>
            {instructors.map((instructor) => {
              const taught = coursesBy(instructor.id);
              const shown = taught.slice(0, 6);
              const socials = [
                { href: instructor.social?.github, label: 'GitHub', Icon: Github },
                { href: instructor.social?.twitter, label: 'X (Twitter)', Icon: Twitter },
                { href: instructor.social?.linkedin, label: 'LinkedIn', Icon: Linkedin },
              ].filter((s) => s.href && s.href !== '#');
              return (
                <li key={instructor.id} className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 py-10 sm:py-14 border-b border-white/10 last:border-b-0">
                  <Link
                    href={`/instructors/${instructor.id}`}
                    className="relative block md:col-span-4 aspect-[4/5] max-w-80 w-full rounded-container overflow-hidden bg-panel"
                    aria-label={`${instructor.name}'s profile`}
                  >
                    <Image
                      src={instructor.avatar || '/assets/pri-next.jpg'}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 320px, 100vw"
                      className="object-cover"
                    />
                  </Link>

                  <div className="md:col-span-8 flex flex-col gap-5">
                    <div>
                      <h2 className="font-heading text-h1 font-bold text-white">
                        <Link href={`/instructors/${instructor.id}`} className="hover:underline decoration-2 underline-offset-8">
                          {instructor.name}
                        </Link>
                      </h2>
                      {instructor.title && <p className="mt-2 text-body text-white/70">{instructor.title}</p>}
                    </div>

                    {instructor.bio && <p className="text-body text-white/80 max-w-reading">{firstSentences(instructor.bio, 2)}</p>}

                    {shown.length > 0 && (
                      <div className="space-y-2">
                        <Label as="div">Teaches</Label>
                        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-small">
                          {shown.map((c) => (
                            <li key={c.slug}>
                              <Link href={`/courses/${c.slug}`} className="hit-44 text-white/85 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white">
                                {c.title}
                              </Link>
                            </li>
                          ))}
                          {taught.length > shown.length && (
                            <li>
                              <Link href={`/instructors/${instructor.id}`} className="hit-44 inline-flex items-center gap-1 font-semibold text-white hover:underline">
                                All {taught.length} courses
                                <ArrowRight size={16} aria-hidden />
                              </Link>
                            </li>
                          )}
                        </ul>
                      </div>
                    )}

                    {socials.length > 0 && (
                      <div className="flex items-center gap-3 text-white/60">
                        {socials.map(({ href, label, Icon }) => (
                          <a
                            key={label}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hit-44 hover:text-white transition-colors"
                            aria-label={`${instructor.name} on ${label}`}
                          >
                            <Icon size={20} aria-hidden />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </main>
    </div>
  );
}
