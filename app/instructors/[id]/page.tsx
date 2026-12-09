import Image from 'next/image';
import Link from 'next/link';
import { ButtonLink, Label, Tag } from '@/components/ui';
import { notFound } from 'next/navigation';
import { INSTRUCTORS } from '@/lib/data';
import { getInstructorAsync, getInstructorCoursesAsync, getInstructorsAsync } from '@/lib/db-data';
import { getCourseImageUrl } from '@/lib/course-image';
import { ArrowRight, ArrowLeft } from 'lucide-react';

export function generateStaticParams() {
  return INSTRUCTORS.map((instructor) => ({
    id: instructor.id,
  }));
}

export default async function InstructorProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const instructor = await getInstructorAsync(id);

  if (!instructor) {
    notFound();
  }

  const courses = await getInstructorCoursesAsync(instructor.id);
  const allInstructors = await getInstructorsAsync();
  const otherInstructors = allInstructors.filter((i) => i.id !== instructor.id);

  return (
    <div className="min-h-screen bg-page text-white selection:bg-sky selection:text-page">
      {/* Header Banner */}
      <section className="relative pt-32 pb-20 overflow-hidden bg-page border-b border-white/10">

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <Link
            href="/instructors"
            className="inline-flex items-center gap-1.5 text-small font-semibold text-white/70 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} aria-hidden /> All instructors
          </Link>
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8 text-center md:text-left">
            <div className="relative w-36 h-36 rounded-container overflow-hidden shrink-0 bg-panel">
              <Image src={instructor.avatar} alt={instructor.name} fill className="object-cover" />
            </div>

            <div className="space-y-4 flex-1">
              <div>
                <Label className="justify-center md:justify-start">Instructor</Label>
                <h1 className="font-heading text-h1 font-bold text-white mt-2">{instructor.name}</h1>
                <p className="text-white/70 font-semibold text-body">{instructor.title}</p>
              </div>

              <p className="text-white/75 text-body max-w-reading">{instructor.bio}</p>

              <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                {instructor.expertise.map((exp, i) => (
                  <Tag key={i}>{exp}</Tag>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-8 text-small text-white/70">
            <span className="font-bold text-white">{instructor.courses}</span>{' '}
            {instructor.courses === 1 ? 'published course' : 'published courses'}
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="font-heading text-h2 font-bold text-white mb-8">Courses by {instructor.name}</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {courses.map((course) => (
            <article key={course.slug} className="rounded-container border border-white/10 bg-panel overflow-hidden flex flex-col hover:border-white/25 transition-colors">
              <div className="relative aspect-video w-full overflow-hidden bg-page">
                <Image src={getCourseImageUrl(course.image)} alt={course.title} fill className="object-cover" />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-heading text-h4 font-bold text-white mb-2">{course.title}</h3>
                  <p className="text-small text-white/70 line-clamp-2">{course.tagline}</p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <span className="font-heading text-h4 font-bold text-white tabular-nums">${course.price}</span>
                  <ButtonLink href={`/courses/${course.slug}`} variant="secondary" size="sm">
                    View course
                    <ArrowRight size={16} aria-hidden />
                  </ButtonLink>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {otherInstructors.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 pt-4">
          <div className="border-t border-white/10 pt-12">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="font-heading text-h2 font-bold text-white">Other instructors</h2>
                <p className="text-small text-white/65 mt-1">Courses from the rest of the BitScholar faculty.</p>
              </div>
              <Link
                href="/instructors"
                className="text-small font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors"
              >
                All instructors <ArrowRight size={16} aria-hidden />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {otherInstructors.map((other) => (
                <Link
                  key={other.id}
                  href={`/instructors/${other.id}`}
                  className="p-5 rounded-container border border-white/10 bg-panel hover:border-white/25 transition-colors flex items-center gap-4 group"
                >
                  <div className="relative w-14 h-14 rounded-container overflow-hidden shrink-0 bg-page">
                    <Image
                      src={other.avatar || '/assets/pri-next.jpg'}
                      alt={other.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-body font-bold text-white truncate">
                      {other.name}
                    </h3>
                    <p className="text-small text-white/65 truncate mt-0.5">{other.title}</p>
                    <p className="mt-1.5 text-small text-white/60 tabular-nums">
                      {other.courses} {other.courses === 1 ? 'course' : 'courses'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
