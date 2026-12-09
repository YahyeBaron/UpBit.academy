import { Metadata } from 'next';
import CurriculumSection from '@/components/curriculum-section';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Curriculum roadmap: the AI-Native Full-Stack Engineer',
  description:
    'The AI-Native Full-Stack Engineer: 12 months, 4 semesters and 4 projects, from HTML, CSS and JavaScript through React, Next.js, Python, Django and DevOps to AI engineering, MCP tools and autonomous agents.',
};

export default function RoadmapPage() {
  return (
    <div className="min-h-screen bg-page text-white selection:bg-ice selection:text-page font-sans antialiased">
      {/* Top spacing below fixed navbar */}
      <div className="pt-24" />
      <CurriculumSection pageHeading />
    </div>
  );
}
