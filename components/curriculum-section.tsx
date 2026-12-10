'use client';

import { Fragment } from 'react';
import { CodeReviewGlyph, DeployGlyph, AgentGlyph, ProjectGlyph, SemesterGlyph } from '@/components/icons';
import { Marker } from '@/components/ui/marks';

interface TrackItem {
  technical: string;
  delivery: string;
}

interface SemesterData {
  title: string;
  tag: string;
  items: TrackItem[];
  output: string;
  /** The semester's focus, drawn with one of the BitScholar glyphs. */
  focus: 'code' | 'deploy' | 'agent';
}

const FOCUS_GLYPH = { code: CodeReviewGlyph, deploy: DeployGlyph, agent: AgentGlyph } as const;

export const COURSE_TITLE = 'The AI-Native Full-Stack Engineer';

const SEMESTERS: SemesterData[] = [
  {
    title: 'Semester 1: Foundations & Core Web',
    tag: 'Months 1–3',
    items: [
      {
        technical: 'HTML, CSS, JavaScript, and TypeScript fundamentals',
        delivery: 'Understanding the user and the problem',
      },
      {
        technical: 'React components, state, and Node.js servers',
        delivery: 'Turning a problem into features and user stories',
      },
      {
        technical: 'Git, the command line, and AI-assisted coding workflows',
        delivery: 'Scoping and planning a first build',
      },
    ],
    output:
      'Project 1: a working web app with a React front end and a Node.js API, a clear problem statement, and a short build plan.',
    focus: 'code',
  },
  {
    title: 'Semester 2: Modern Full-Stack & APIs',
    tag: 'Months 4–6',
    items: [
      {
        technical: 'Next.js with TypeScript and UI animations',
        delivery: 'Requirement discovery and writing PRDs',
      },
      {
        technical: 'REST API design and integration',
        delivery: 'Data modelling choices and API contracts',
      },
      {
        technical: 'Databases, Python, and Flask services',
        delivery: 'Communicating scope, choices, and trade-offs',
      },
    ],
    output:
      'Project 2: a full-stack Next.js app backed by a database and a Flask API, an API specification, and a record of key design decisions.',
    focus: 'code',
  },
  {
    title: 'Semester 3: Backend Architecture & DevOps',
    tag: 'Months 7–9',
    items: [
      {
        technical: 'Django applications and backend architecture',
        delivery: 'Architecture reviews and design documents',
      },
      {
        technical: 'DevOps: CI/CD pipelines, containers, and environments',
        delivery: 'Release planning and iteration cycles',
      },
      {
        technical: 'System design, deployment engineering, and monitoring',
        delivery: 'Handling incidents, feedback, and scope change',
      },
    ],
    output:
      'Project 3: a Django service deployed to the cloud through a CI/CD pipeline, deployment-ready documentation, and a system design write-up.',
    focus: 'deploy',
  },
  {
    title: 'Semester 4: AI Engineering & Agentic Systems',
    tag: 'Months 10–12',
    items: [
      {
        technical: 'AI engineering: model APIs, prompting patterns, and RAG',
        delivery: 'Framing a useful, testable AI use case',
      },
      {
        technical: 'MCP (Model Context Protocol) tools and autonomous agents',
        delivery: 'Measuring AI quality, cost, and risk',
      },
      {
        technical: 'LLM applications, workflows, evaluation, and guardrails',
        delivery: 'Capstone presentation and live demo rehearsal',
      },
    ],
    output:
      'Project 4: an AI agent that uses MCP tools to complete a real task, deployed and demoed live, plus a portfolio of all four projects with a written case study for each.',
    focus: 'agent',
  },
];

export default function CurriculumSection({
  rounded = false,
  pageHeading = false,
}: {
  rounded?: boolean;
  /** True when this section is the page itself (/roadmap): title is the h1, semesters are h2. */
  pageHeading?: boolean;
}) {
  const TitleTag = pageHeading ? 'h1' : 'h2';
  const SemesterTag = pageHeading ? 'h2' : 'h3';
  return (
    <section
      id="roadmap"
      className={`section_curriculum theme-light2 relative bg-white text-page py-16 sm:py-20 lg:py-28 ${
        rounded ? 'rounded-container' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="curriculum-new grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="curriculum-sticky-title lg:col-span-5 lg:sticky lg:top-28 self-start space-y-4">
            <p className="flex items-center gap-2 font-heading text-label font-bold uppercase text-brand-navy">
              <Marker />
              Curriculum
            </p>
            <TitleTag className="font-heading text-h2 font-bold text-page">
              {COURSE_TITLE}: 12 months, four semesters
            </TitleTag>
            <p className="text-body text-page/75 max-w-md">
              Each semester returns to the same delivery questions with harder constraints, so
              nothing is learned once and forgotten.
            </p>
          </div>

          <ol className="lg:col-span-7 flex flex-col gap-8 lg:gap-12 pb-8">
            {SEMESTERS.map((phase, idx) => {
              const Focus = FOCUS_GLYPH[phase.focus];
              const [, name] = phase.title.split(/:\s*/);
              return (
                <li
                  key={phase.title}
                  className="rounded-container bg-white border border-page/15 p-6 sm:p-8 lg:p-10 flex flex-col gap-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 min-w-0">
                      <p className="flex items-center gap-2 text-small font-semibold text-page/70">
                        <SemesterGlyph size={16} />
                        {phase.tag}
                      </p>
                      <SemesterTag className="font-heading text-h3 font-bold text-page">
                        <span className="sr-only">Semester {idx + 1}: </span>
                        {name ?? phase.title}
                      </SemesterTag>
                    </div>
                    <span className="flex items-start gap-3 shrink-0">
                      <Focus size={24} className="mt-2 text-brand-navy" />
                      <span aria-hidden className="font-heading text-[4rem] sm:text-[5rem] leading-[0.8] font-bold tracking-[-0.04em] tabular-nums text-page">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 border-t border-page/15 pt-5">
                    <p className="font-heading text-label font-bold uppercase text-brand-navy">Technical track</p>
                    <p className="hidden sm:block font-heading text-label font-bold uppercase text-brand-navy">Product and delivery track</p>
                    {phase.items.map((item, itemIdx) => (
                      <Fragment key={itemIdx}>
                        <p className="flex items-start gap-3 text-small text-page/85 m-0">
                          <Marker className="mt-1.5" />
                          {item.technical}
                        </p>
                        <p className="flex items-start gap-3 text-small text-page/85 m-0">
                          <Marker className="mt-1.5 bg-brand-navy" />
                          <span><span className="sm:hidden font-semibold">Delivery: </span>{item.delivery}</span>
                        </p>
                      </Fragment>
                    ))}
                  </div>

                  <div className="border-t border-page/15 pt-5 space-y-2">
                    <p className="flex items-center gap-2 font-heading text-label font-bold uppercase text-brand-navy">
                      <ProjectGlyph size={16} />
                      You produce
                    </p>
                    <p className="text-small font-medium text-page m-0">{phase.output}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
