'use client';

// Wraps the homepage sections (server components) and switches on their interactive parts once
// the page has mounted: modals, sliders, the video player, tabs, the FAQ accordion and so on.
// Everything is undone on unmount, so client navigation back to the homepage starts clean.
import { useEffect, useRef, type ReactNode } from 'react';
import type { Behavior, Disposer } from './behaviors/disposer';
import { initModals } from './behaviors/modals';
import {
  initAccordion,
  initCohortJourney,
  initCountUp,
  initLeadForms,
  initProcessSteps,
  initReadMore,
  initTabs,
} from './behaviors/sections';
import { initReportSliders, initSwipers } from './behaviors/sliders';
import { initVideoPlayers } from './behaviors/video-player';

const BEHAVIORS: Array<[string, Behavior]> = [
  ['modals', initModals],
  ['cohort journey', initCohortJourney],
  ['process steps', initProcessSteps],
  ['read more', initReadMore],
  ['lead forms', initLeadForms],
  ['tabs', initTabs],
  ['report slider', initReportSliders],
  ['count-up', initCountUp],
  ['video player', initVideoPlayers],
  ['swiper', initSwipers],
  ['accordion', initAccordion],
];

export function HomeShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const started: Disposer[] = [];
    for (const [name, init] of BEHAVIORS) {
      try {
        started.push(init(root));
      } catch (err) {
        // One broken widget shouldn't stop the rest of the page from working.
        console.error(`[home] ${name} failed to start`, err);
      }
    }
    return () => {
      for (const d of started.reverse()) d.dispose();
    };
  }, []);

  return (
    <div ref={ref} className="page-wrapper">
      {children}
    </div>
  );
}
