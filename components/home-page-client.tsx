'use client';

import { useEffect, useRef } from 'react';
import CurriculumSection from '@/components/curriculum-section';
import { HOME_SCRIPTS_RAN_ATTR } from '@/lib/home-scripts-marker';

interface HomePageClientProps {
  html: string;
}

const SLOT_MARKER = '<!-- CURRICULUM_SECTION_SLOT -->';

export default function HomePageClient({ html }: HomePageClientProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // The html whose scripts this component has already run. A ref survives React Strict Mode's
  // development-only mount → cleanup → mount, so the scripts still run exactly once.
  const scriptsRanFor = useRef<string | null>(null);

  const hasMarker = html.includes(SLOT_MARKER);
  if (!hasMarker && typeof console !== 'undefined') {
    console.error(`[HomePageClient] Missing "${SLOT_MARKER}" marker in homepage HTML template.`);
  }

  const [part1, part2] = hasMarker ? html.split(SLOT_MARKER) : [html, ''];

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    // Full page load: the browser has already run the inline scripts in the server HTML.
    // Running them again would bind every slider, form and player twice.
    if (root.querySelector(`script[${HOME_SCRIPTS_RAN_ATTR}="1"]`)) return;
    if (scriptsRanFor.current === html) return;
    scriptsRanFor.current = html;

    const deferredDomReadyCallbacks: EventListenerOrEventListenerObject[] = [];

    // Intercept DOMContentLoaded registrations when React mounts after DOMContentLoaded has fired
    const origDocAddEventListener = document.addEventListener.bind(document);
    const alreadyLoaded = document.readyState !== 'loading';

    if (alreadyLoaded) {
      document.addEventListener = function (
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | AddEventListenerOptions
      ) {
        if (type === 'DOMContentLoaded' && listener) {
          deferredDomReadyCallbacks.push(listener);
          return;
        }
        return origDocAddEventListener(type, listener as EventListenerOrEventListenerObject, options);
      } as typeof document.addEventListener;
    }

    async function runScriptsSequentially() {
      const scripts = Array.from(root!.querySelectorAll('script'));

      for (const oldScript of scripts) {
        if (oldScript.dataset.executed === 'true') continue;

        const newScript = document.createElement('script');
        Array.from(oldScript.attributes).forEach((attr) => {
          newScript.setAttribute(attr.name, attr.value);
        });
        newScript.dataset.executed = 'true';

        if (oldScript.src) {
          await new Promise<void>((resolve) => {
            newScript.onload = () => resolve();
            newScript.onerror = (err) => {
              console.warn(`[HomePageClient] Failed to load script: ${oldScript.src}`, err);
              resolve();
            };
            oldScript.parentNode?.replaceChild(newScript, oldScript);
          });
        } else {
          try {
            newScript.textContent = oldScript.textContent;
            oldScript.parentNode?.replaceChild(newScript, oldScript);
          } catch (err) {
            console.error('[HomePageClient] Inline script execution error:', err);
          }
        }
      }

      // Restore original document.addEventListener and replay queued DOMContentLoaded callbacks
      document.addEventListener = origDocAddEventListener;

      if (deferredDomReadyCallbacks.length > 0) {
        const syntheticEvent = new Event('DOMContentLoaded', { bubbles: true, cancelable: false });
        for (const cb of deferredDomReadyCallbacks) {
          try {
            if (typeof cb === 'function') {
              cb.call(document, syntheticEvent);
            } else if (cb && typeof cb.handleEvent === 'function') {
              cb.handleEvent(syntheticEvent);
            }
          } catch (err) {
            console.error('[HomePageClient] DOMContentLoaded handler error:', err);
          }
        }
      }
    }

    runScriptsSequentially().catch((err) => {
      document.addEventListener = origDocAddEventListener;
      console.error('[HomePageClient] Script orchestration failure:', err);
    });

    // No cleanup: the run finishes on its own and then restores document.addEventListener.
    // Cancelling it halfway would drop DOMContentLoaded callbacks that earlier scripts queued.
  }, [html]);

  return (
    <div ref={containerRef} className="page-wrapper">
      <div
        dangerouslySetInnerHTML={{ __html: part1 }}
        suppressHydrationWarning
      />
      <CurriculumSection />
      {part2 && (
        <div
          dangerouslySetInnerHTML={{ __html: part2 }}
          suppressHydrationWarning
        />
      )}
    </div>
  );
}
