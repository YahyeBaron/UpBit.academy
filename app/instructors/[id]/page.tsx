import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { INSTRUCTORS } from '@/lib/data';
import { getInstructorAsync, getInstructorCoursesAsync, getInstructorsAsync } from '@/lib/db-data';
import { getCourseImageUrl } from '@/lib/course-image';
import { Star, ArrowRight, ArrowLeft } from 'lucide-react';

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
    <div className="min-h-screen bg-[#050914] text-white selection:bg-[#A8D8FF] selection:text-[#050914]">
      {/* Header Banner */}
      <section className="relative pt-32 pb-20 overflow-hidden bg-[#050914] border-b border-[#A8D8FF]/15">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(168,216,255,0.14),transparent_70%)]" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <Link
            href="/instructors"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8D8FF]/80 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} /> Back to All Instructors
          </Link>
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8 text-center md:text-left">
            <div className="relative w-36 h-36 rounded-3xl overflow-hidden border-4 border-[#A8D8FF]/40 shadow-2xl shadow-[#050914] shrink-0">
              <Image src={instructor.avatar} alt={instructor.name} fill className="object-cover" />
            </div>

            <div className="space-y-4 flex-1">
              <div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#A8D8FF]/15 text-[#A8D8FF] border border-[#A8D8FF]/30">
                  Lead Instructor
                </span>
                <h1 className="text-3xl sm:text-4xl font-black text-white mt-2">{instructor.name}</h1>
                <p className="text-[#A8D8FF] font-semibold text-base">{instructor.title}</p>
              </div>

              <p className="text-white/75 text-sm max-w-2xl leading-relaxed">{instructor.bio}</p>

              <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                {instructor.expertise.map((exp, i) => (
                  <span key={i} className="px-3 py-1 rounded-lg bg-[#0A1124] border border-[#A8D8FF]/20 text-xs font-semibold text-white/85">
                    {exp}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 p-6 rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] backdrop-blur-md text-center">
            <div>
              <div className="text-2xl font-black text-white flex items-center justify-center gap-1">
                <Star size={18} className="text-[#FF4D5A] fill-[#FF4D5A]" />
                {instructor.rating}
              </div>
              <div className="text-xs text-white/65 mt-1">Instructor Rating</div>
            </div>

            <div>
              <div className="text-2xl font-black text-white">{instructor.students.toLocaleString()}</div>
              <div className="text-xs text-white/65 mt-1">Total Students</div>
            </div>

            <div>
              <div className="text-2xl font-black text-white">{instructor.reviews.toLocaleString()}</div>
              <div className="text-xs text-white/65 mt-1">Reviews</div>
            </div>

            <div>
              <div className="text-2xl font-black text-white">{instructor.courses}</div>
              <div className="text-xs text-white/65 mt-1">Courses Published</div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-2xl font-bold text-white mb-8">Courses by {instructor.name}</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {courses.map((course) => (
            <div key={course.slug} className="rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] overflow-hidden flex flex-col hover:border-[#A8D8FF]/50 transition-all">
              <div className="relative aspect-video w-full overflow-hidden bg-[#050914]">
                <Image src={getCourseImageUrl(course.image)} alt={course.title} fill className="object-cover" />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">{course.title}</h3>
                  <p className="text-xs text-white/70 line-clamp-2">{course.tagline}</p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-[#A8D8FF]/15">
                  <span className="text-xl font-black text-white">${course.price}</span>
                  <Link
                    href={`/courses/${course.slug}`}
                    className="flex items-center gap-1 px-4 py-2 rounded-xl bg-[#FF4D5A] text-white text-xs font-bold hover:bg-[#E63B48] transition-colors"
                  >
                    View Course
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {otherInstructors.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 pt-4">
          <div className="border-t border-[#A8D8FF]/15 pt-12">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold text-white">Other Faculty &amp; Mentors</h2>
                <p className="text-xs text-white/65 mt-1">
                  Explore other specialized courses taught by BitScholar Academy instructors
                </p>
              </div>
              <Link
                href="/instructors"
                className="text-xs font-bold text-[#A8D8FF] hover:text-white flex items-center gap-1 transition-colors"
              >
                View All Instructors <ArrowRight size={13} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {otherInstructors.map((other) => (
                <Link
                  key={other.id}
                  href={`/instructors/${other.id}`}
                  className="p-5 rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] hover:border-[#A8D8FF]/50 transition-all flex items-center gap-4 group shadow-xl"
                >
                  <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-[#A8D8FF]/25 shrink-0 bg-[#050914] group-hover:border-[#A8D8FF] transition-colors">
                    <Image
                      src={other.avatar || '/assets/pri-next.jpg'}
                      alt={other.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-white group-hover:text-[#A8D8FF] transition-colors truncate">
                      {other.name}
                    </h3>
                    <p className="text-xs text-white/65 truncate mt-0.5">{other.title}</p>
                    <div className="flex items-center gap-2 mt-1.5 text-[11px] text-white/60">
                      <span className="text-[#A8D8FF] font-mono font-semibold">
                        {other.courses || 0} courses
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-[#FF4D5A] font-medium">
                        <Star size={10} className="fill-[#FF4D5A]" />
                        {other.rating || 5.0}
                      </span>
                    </div>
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
