'use client';

import { useEffect, useRef } from 'react';
import CurriculumSection from '@/components/curriculum-section';

interface HomePageClientProps {
  html: string;
}

const SLOT_MARKER = '<!-- CURRICULUM_SECTION_SLOT -->';

export default function HomePageClient({ html }: HomePageClientProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const hasMarker = html.includes(SLOT_MARKER);
  if (!hasMarker && typeof console !== 'undefined') {
    console.error(`[HomePageClient] Missing "${SLOT_MARKER}" marker in homepage HTML template.`);
  }

  const [part1, part2] = hasMarker ? html.split(SLOT_MARKER) : [html, ''];

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    let cancelled = false;
    const injectedScripts: HTMLScriptElement[] = [];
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
        if (cancelled) break;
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
            injectedScripts.push(newScript);
          });
        } else {
          try {
            newScript.textContent = oldScript.textContent;
            oldScript.parentNode?.replaceChild(newScript, oldScript);
            injectedScripts.push(newScript);
          } catch (err) {
            console.error('[HomePageClient] Inline script execution error:', err);
          }
        }
      }

      // Restore original document.addEventListener and replay queued DOMContentLoaded callbacks
      document.addEventListener = origDocAddEventListener;

      if (!cancelled && deferredDomReadyCallbacks.length > 0) {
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

    return () => {
      cancelled = true;
      document.addEventListener = origDocAddEventListener;
      injectedScripts.forEach((s) => s.remove());
    };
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
