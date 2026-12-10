import { getCoursesAsync } from '@/lib/db-data';
import CurriculumSection from '@/components/curriculum-section';
import { HomeShell } from '@/components/home/home-shell';
import { HomeCourseCards, HomeViewAllButton } from '@/components/home/home-course-cards';
import { HomeModals } from '@/components/home/sections/home-modals';
import { HeroSection } from '@/components/home/sections/hero-section';
import { DemandSection } from '@/components/home/sections/demand-section';
import { CoursesSection } from '@/components/home/sections/courses-section';
import { LifecycleSection } from '@/components/home/sections/lifecycle-section';
import { IntroSection } from '@/components/home/sections/intro-section';
import { BuildersSection } from '@/components/home/sections/builders-section';
import { MethodSection } from '@/components/home/sections/method-section';
import { BlocksSection } from '@/components/home/sections/blocks-section';
import { CohortSection } from '@/components/home/sections/cohort-section';
import { ReportSection } from '@/components/home/sections/report-section';
import { CareerSection } from '@/components/home/sections/career-section';
import { AdmissionSection } from '@/components/home/sections/admission-section';
import { EligibilitySection } from '@/components/home/sections/eligibility-section';
import { FaqSection } from '@/components/home/sections/faq-section';
import { AfeCourseSection } from '@/components/home/sections/afe-course-section';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// The homepage, section by section, in the order the Webflow page had them. The wrappers
// (page-wrapper, the two plain divs, main-wrapper) are kept because the CSS was written against them.
export default async function Home() {
  const courses = await getCoursesAsync();

  return (
    <>
      {/* The styles that were inline <style> blocks in the Webflow page, after webflow.css as before. */}
      <link href="/assets/css/home.css" rel="stylesheet" type="text/css" />
      <HomeShell>
        <div>
          <HomeModals />
          <div className="main-wrapper">
            <HeroSection />
            <DemandSection />
            <CoursesSection cards={<HomeCourseCards courses={courses} />} viewAll={<HomeViewAllButton />} />
          </div>
          <LifecycleSection />
          <IntroSection />
          <BuildersSection />
          <MethodSection />
          <BlocksSection />
        </div>
        <CurriculumSection />
        <div>
          <CohortSection />
          <ReportSection />
          <CareerSection />
          <AdmissionSection />
          <EligibilitySection />
          <FaqSection />
          <AfeCourseSection />
          <div className="w-embed w-script" />
        </div>
      </HomeShell>
    </>
  );
}
