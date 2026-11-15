'use client';

import { useEffect, useRef } from 'react';
import CurriculumSection from '@/components/curriculum-section';

interface HomePageClientProps {
  html: string;
}

export default function HomePageClient({ html }: HomePageClientProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Split template cleanly at slot marker so CurriculumSection is a native React component
  const parts = html.split('<!-- CURRICULUM_SECTION_SLOT -->');
  const part1 = parts[0] || '';
  const part2 = parts[1] || '';

  useEffect(() => {
    if (!containerRef.current) return;

    // Execute scripts sequentially in DOM order
    const scripts = Array.from(containerRef.current.querySelectorAll('script'));

    let promise = Promise.resolve();
    scripts.forEach((oldScript) => {
      promise = promise.then(() => {
        return new Promise<void>((resolve) => {
          const newScript = document.createElement('script');
          Array.from(oldScript.attributes).forEach((attr) => {
            newScript.setAttribute(attr.name, attr.value);
          });

          if (oldScript.src) {
            newScript.onload = () => resolve();
            newScript.onerror = () => resolve();
          } else {
            newScript.textContent = oldScript.textContent;
            setTimeout(resolve, 10);
          }

          oldScript.parentNode?.replaceChild(newScript, oldScript);
          if (!oldScript.src) {
            resolve();
          }
        });
      });
    });
  }, [html]);

  return (
    <div ref={containerRef}>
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
