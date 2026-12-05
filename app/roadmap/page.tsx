import { Metadata } from 'next';
import CurriculumSection from '@/components/curriculum-section';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: '32-Week Curriculum Roadmap | UpBit Academy',
  description:
    '32 weeks: from a clear problem to a working system. The curriculum builds in phases. Each phase returns to the same delivery questions with more demanding constraints, so nothing is learned once and forgotten.',
};

export default function RoadmapPage() {
  return (
    <div className="min-h-screen bg-[#050914] text-white selection:bg-[#A8D8FF] selection:text-[#050914] font-sans antialiased">
      {/* Top spacing below fixed navbar */}
      <div className="pt-24" />
      <CurriculumSection />
    </div>
  );
}
