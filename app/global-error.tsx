'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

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
        <div className="max-w-md w-full p-8 rounded-3xl bg-panel border border-ice/20 shadow-2xl space-y-5">
          {/* Brand kit 03-Icon (plain img: this page renders outside the root layout) */}
          <img src="/brand/03-Icon/svg/bitscholar-academy-icon-for-dark-bg.svg" alt="BitScholar Academy" width={72} height={72} className="mx-auto" style={{ margin: '24px auto' }} />
          <h2 className="text-2xl font-bold text-white">Something went wrong</h2>
          <p className="text-white/70 text-sm leading-relaxed">
            An unexpected error occurred. Our engineering team has been automatically alerted via Sentry telemetry.
          </p>
          <button
            onClick={() => reset()}
            className="w-full py-3 px-5 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-brand-navy text-sm font-bold transition-all shadow-lg shadow-brand-coral/25"
          >
            Try again
          </button>
          <a href="/" className="block w-full py-3 px-5 rounded-xl border border-ice/30 text-white text-sm font-bold hover:bg-panel-raised transition-all">
            Back to home
          </a>
        </div>
      </body>
    </html>
  );
}
