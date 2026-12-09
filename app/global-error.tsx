'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import { buttonClasses } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-page text-white flex min-h-screen flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-md w-full p-8 rounded-container bg-panel border border-white/10 space-y-5">
          {/* Brand kit 03-Icon (plain img: this page renders outside the root layout) */}
          <img src="/brand/03-Icon/svg/bitscholar-academy-icon-for-dark-bg.svg" alt="BitScholar Academy" width={72} height={72} className="mx-auto" style={{ margin: '24px auto' }} />
          <h1 className="text-2xl font-bold text-white">This page didn&apos;t load</h1>
          <p className="text-white/70 text-sm leading-relaxed">
            The error has been logged. Try again, or go back to the homepage.
          </p>
          <button type="button" onClick={() => reset()} className={buttonClasses({ className: 'w-full' })}>
            Try again
          </button>
          <a href="/" className={buttonClasses({ variant: 'secondary', className: 'w-full' })}>
            Go to the homepage
          </a>
        </div>
      </body>
    </html>
  );
}
