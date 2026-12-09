'use client';

import { Fragment } from 'react';
import { motion } from 'framer-motion';

interface TrackItem {
  technical: string;
  delivery: string;
}

interface SemesterData {
  title: string;
  tag: string;
  items: TrackItem[];
  output: string;
}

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
      style={{ overflow: 'visible' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" style={{ overflow: 'visible' }}>
        <div
          className="curriculum-new grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start"
          style={{ overflow: 'visible' }}
        >
          {/* 1. Sticky Left Title Container */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="curriculum-sticky-title lg:col-span-5 lg:sticky lg:top-28 self-start z-20 space-y-4"
          >
            <p className="font-heading text-sm sm:text-base font-bold uppercase tracking-widest text-brand-navy">
              Curriculum
            </p>
            <TitleTag className="font-heading text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight leading-[1.15] text-page">
              <span className="text-brand-coral">12 months:</span> {COURSE_TITLE}
            </TitleTag>
            <p className="text-sm sm:text-base text-page/75 leading-relaxed max-w-md">
              The curriculum runs in four 3-month semesters. Each semester returns to the same
              delivery questions with more demanding constraints, so nothing
              is learned once and forgotten.
            </p>
          </motion.div>

          {/* 2. Right-Hand Column with Preserved White Cards & Ice Blue Borders */}
          <div className="lg:col-span-7 flex flex-col gap-10 lg:gap-16 pb-8">
            {SEMESTERS.map((phase, idx) => (
              <motion.div
                key={phase.title}
                initial={{ opacity: 0, y: 48, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                whileHover={{
                  y: -6,
                  boxShadow: '0 24px 48px rgba(5, 9, 20, 0.12)',
                }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.65,
                  ease: [0.21, 0.47, 0.32, 0.98],
                  delay: idx * 0.06,
                }}
                className="rounded-container bg-white border-2 border-sky p-6 sm:p-8 lg:p-10 shadow-[0_12px_36px_rgba(5,9,20,0.06)] flex flex-col justify-between gap-6 transition-shadow"
              >
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SemesterTag className="font-heading text-xl sm:text-2xl font-bold text-page">
                      {phase.title}
                    </SemesterTag>
                    <span className="px-3.5 py-1 rounded-full bg-sky text-page font-heading text-xs font-bold shrink-0">
                      {phase.tag}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="font-heading text-sm sm:text-base font-bold text-brand-navy">
                      Technical Track
                    </div>
                    <div className="font-heading text-sm sm:text-base font-bold text-page">
                      Product &amp; Delivery Track
                    </div>
                  </div>

                  <div className="h-px w-full bg-sky/60" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    {phase.items.map((item, itemIdx) => (
                      <Fragment key={itemIdx}>
                        <div className="flex items-start gap-3">
                          <div className="w-5 h-5 rounded-full bg-brand-coral text-brand-navy flex items-center justify-center shrink-0 mt-0.5 p-1">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="100%"
                              viewBox="0 0 23 23"
                              fill="none"
                            >
                              <path
                                d="M3.83203 12.1929L8.70929 17.0702L18.4638 6.6189"
                                stroke="currentColor"
                                strokeWidth="2.78701"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </div>
                          <p className="text-sm text-page/85 leading-snug m-0">
                            {item.technical}
                          </p>
                        </div>

                        <div className="flex items-start gap-3">
                          <div className="w-5 h-5 rounded-full bg-page text-sky flex items-center justify-center shrink-0 mt-0.5 p-1">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="100%"
                              viewBox="0 0 23 23"
                              fill="none"
                            >
                              <path
                                d="M3.83203 12.1929L8.70929 17.0702L18.4638 6.6189"
                                stroke="currentColor"
                                strokeWidth="2.78701"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </div>
                          <p className="text-sm text-page/85 leading-snug m-0">
                            {item.delivery}
                          </p>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-sky/40 space-y-1.5">
                  <div className="font-heading text-xs font-bold uppercase tracking-wider text-brand-navy">
                    You Produce
                  </div>
                  <p className="text-sm font-medium text-page leading-relaxed m-0">
                    {phase.output}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
