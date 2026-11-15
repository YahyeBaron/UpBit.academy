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

export default function CurriculumSection() {
  return (
    <section
      id="roadmap"
      className="section_curriculum theme-light2 relative"
      style={{ overflow: 'visible' }}
    >
      <div
        className="padding-global padding-section-medium"
        style={{ overflow: 'visible' }}
      >
        <div className="container-large" style={{ overflow: 'visible' }}>
          <div
            className="w-layout-grid curriculum-new grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-start"
            style={{
              display: 'grid',
              alignItems: 'start',
              overflow: 'visible',
            }}
          >
            {/* 1. Sticky Left Title Container */}
            <div
              className="sticky-wrap lg:col-span-5 sticky top-28 self-start z-20"
              style={{
                position: 'sticky',
                top: '7rem', // 112px, comfortably below floating nav
                alignSelf: 'flex-start',
                zIndex: 20,
              }}
            >
              <div className="margin-bottom margin-xsmall">
                <p className="heading-style-h5 caps-medium">Curriculum</p>
              </div>
              <div className="margin-bottom margin-small">
                <h3 className="font-space-grotesk text-weight-bold lg-mobile">
                  <span className="text-gradient">32 weeks:</span> from a clear
                  problem to a working system
                </h3>
              </div>
              <p className="text-color-secondary">
                The curriculum builds in phases. Each phase returns to the same
                delivery questions with more demanding constraints, so nothing
                is learned once and forgotten.
              </p>
            </div>

            {/* 2. Right-Hand Column with Staggered Framer Motion Scroll Reveal Cards */}
            <div className="flex-vertical-stretch _1-5rem lg:col-span-7 flex flex-col gap-20 lg:gap-32 pb-24">
              {PHASES.map((phase, index) => (
                <motion.div
                  key={phase.title}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{
                    duration: 0.7,
                    ease: [0.21, 0.47, 0.32, 0.98],
                    delay: 0.1,
                  }}
                  className="curriculum-card-new min-h-[460px] lg:min-h-[500px] flex flex-col justify-between"
                  style={{
                    backgroundColor: 'rgba(10, 14, 28, 0.75)',
                    backdropFilter: 'blur(16px)',
                  }}
                >
                  <div className="border-color-grad" />
                  <div className="bg-overlay-label curriculum-light" />
                  <div className="curriuculum-content flex flex-col justify-between h-full">
                    <div>
                      <div className="flex-hori-space-btw-center center">
                        <h3 className="heading-style-h5 space-grotext-medium">
                          {phase.title}
                        </h3>
                        <div className="tag-text-curr">{phase.tag}</div>
                      </div>
                      <div className="w-layout-grid grid">
                        <div className="text-color-pink">
                          <div className="heading-style-h6">Technical Track</div>
                        </div>
                        <div className="text-color-yellow-dark">
                          <div className="heading-style-h6">
                            Consulting Track
                          </div>
                        </div>
                      </div>
                      <div className="divider-horizontal" />
                      <div className="w-layout-grid grid">
                        {phase.items.map((item, itemIdx) => (
                          <Fragment key={itemIdx}>
                            <div className="flex-horizontal-center">
                              <div className="circle_icon-wrap-curr">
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
                              <p className="text-small-mobile2">{item.technical}</p>
                            </div>
                            <div className="flex-horizontal-center">
                              <div className="circle_icon-wrap-curr yellow">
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
                              <p className="text-small-mobile2">{item.consulting}</p>
                            </div>
                          </Fragment>
                        ))}
                      </div>
                    </div>

                    <div className="margin-top margin-xsmall pt-4">
                      <div className="flex-vertical _0-5rem">
                        <div className="label-cur text-color-pink text-small-mobile">
                          You Produce
                        </div>
                        <p className="text-small-mobile2">{phase.output}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
