'use client';

import { Fragment } from 'react';
import { motion } from 'framer-motion';

interface TrackItem {
  technical: string;
  consulting: string;
}

interface PhaseData {
  title: string;
  tag: string;
  items: TrackItem[];
  output: string;
}

const PHASES: PhaseData[] = [
  {
    title: 'Phase 1: Foundations',
    tag: 'Weeks 1–4',
    items: [
      {
        technical: 'Python, Git, workflows, modern AI tooling',
        consulting: 'Understanding the business problem',
      },
      {
        technical: 'Prompting patterns and APIs',
        consulting: 'Asking better questions',
      },
      {
        technical: 'Basic system design',
        consulting: 'Framing a testable AI use case',
      },
    ],
    output:
      'A first working AI tool, a clear problem statement, and an initial solution outline.',
  },
  {
    title: 'Phase 2: Core Build (IIT Modules)',
    tag: 'Weeks 5–12',
    items: [
      {
        technical: 'LLM applications and workflows',
        consulting: 'Requirement discovery',
      },
      {
        technical: 'Context engineering and RAG foundations',
        consulting: 'PRDs and solution design documents',
      },
      {
        technical:
          'Early evaluation, reliability, and application-layer patterns',
        consulting: 'Communicating scope, choices, and trade-offs',
      },
    ],
    output:
      'A deployable AI system, an architecture view, and a record of key design decisions.',
  },
  {
    title: 'Phase 3: Deployment Depth',
    tag: 'Weeks 13–20',
    items: [
      {
        technical: 'Advanced retrieval and RAG',
        consulting: 'Stakeholder alignment',
      },
      {
        technical: 'Evaluation, monitoring, and iteration',
        consulting: 'Delivery planning and iteration cycles',
      },
      {
        technical: 'Scale, reliability, and security failure handling',
        consulting:
          'Managing feedback, scope change, and competing constraints',
      },
    ],
    output:
      'A production-oriented system, deployment-ready documentation, and a clear ownership narrative.',
  },
  {
    title: 'Phase 4: Capstone & Mastery',
    tag: 'Weeks 21–32',
    items: [
      {
        technical: 'MCP tools, policies, and production deployment',
        consulting: 'End-to-end engagement simulation',
      },
      {
        technical: 'Multi-agent design',
        consulting: 'Case study writing',
      },
      {
        technical: 'An SLM you train and serve yourself',
        consulting: 'Capstone presentation rehearsal',
      },
    ],
    output:
      'Two full projects, five written case studies, a portfolio narrative, and a capstone system demoed live to the evaluation panel.',
  },
];

export default function CurriculumSection({ rounded = false }: { rounded?: boolean }) {
  return (
    <section
      id="roadmap"
      className={`section_curriculum theme-light2 relative bg-white text-[#050914] py-16 sm:py-20 lg:py-28 ${
        rounded ? 'rounded-3xl' : ''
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
            <p className="font-space-grotesk text-sm sm:text-base font-bold uppercase tracking-widest text-[#FF4D5A]">
              Curriculum
            </p>
            <h3 className="font-space-grotesk text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight leading-[1.15] text-[#050914]">
              <span className="text-[#FF4D5A]">32 weeks:</span> from a clear
              problem to a working system
            </h3>
            <p className="text-sm sm:text-base text-[#050914]/75 leading-relaxed max-w-md">
              The curriculum builds in phases. Each phase returns to the same
              delivery questions with more demanding constraints, so nothing
              is learned once and forgotten.
            </p>
          </motion.div>

          {/* 2. Right-Hand Column with Preserved White Cards & Ice Blue Borders */}
          <div className="lg:col-span-7 flex flex-col gap-10 lg:gap-16 pb-8">
            {PHASES.map((phase, idx) => (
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
                className="rounded-2xl bg-white border-2 border-[#A8D8FF] p-6 sm:p-8 lg:p-10 shadow-[0_12px_36px_rgba(5,9,20,0.06)] flex flex-col justify-between gap-6 transition-shadow"
              >
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-space-grotesk text-xl sm:text-2xl font-bold text-[#050914]">
                      {phase.title}
                    </h3>
                    <span className="px-3.5 py-1 rounded-full bg-[#A8D8FF] text-[#050914] font-space-grotesk text-xs font-bold shrink-0">
                      {phase.tag}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="font-space-grotesk text-sm sm:text-base font-bold text-[#FF4D5A]">
                      Technical Track
                    </div>
                    <div className="font-space-grotesk text-sm sm:text-base font-bold text-[#050914]">
                      Consulting Track
                    </div>
                  </div>

                  <div className="h-px w-full bg-[#A8D8FF]/60" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    {phase.items.map((item, itemIdx) => (
                      <Fragment key={itemIdx}>
                        <div className="flex items-start gap-3">
                          <div className="w-5 h-5 rounded-full bg-[#FF4D5A] text-white flex items-center justify-center shrink-0 mt-0.5 p-1">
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
                          <p className="text-sm text-[#050914]/85 leading-snug m-0">
                            {item.technical}
                          </p>
                        </div>

                        <div className="flex items-start gap-3">
                          <div className="w-5 h-5 rounded-full bg-[#050914] text-[#A8D8FF] flex items-center justify-center shrink-0 mt-0.5 p-1">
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
                          <p className="text-sm text-[#050914]/85 leading-snug m-0">
                            {item.consulting}
                          </p>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#A8D8FF]/40 space-y-1.5">
                  <div className="font-space-grotesk text-xs font-bold uppercase tracking-wider text-[#FF4D5A]">
                    You Produce
                  </div>
                  <p className="text-sm font-medium text-[#050914] leading-relaxed m-0">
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
