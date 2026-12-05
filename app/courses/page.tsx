import { getCoursesAsync } from '@/lib/db-data';
import CoursesCatalogClient from '@/components/courses-catalog-client';
import Navbar from '@/components/navbar';
import Footer from '@/components/footer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function CoursesCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const initialTab = sp?.tab === 'roadmap' || sp?.category === 'roadmap' ? 'roadmap' : 'catalog';
  const courses = await getCoursesAsync();

  return (
    <>
      <Navbar />
      <main className="flex-1">
        <CoursesCatalogClient key={initialTab} initialCourses={courses} initialTab={initialTab} />
      </main>
      <Footer />
    </>
  );
}
