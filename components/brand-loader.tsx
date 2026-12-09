import Logo from '@/components/logo';

/**
 * Loading / splash state: the BitScholar icon, centred, with a gentle pulse (never spinning).
 * Brand kit 03-Icon. Respects reduced-motion preferences.
 */
export default function BrandLoader({
  label = 'Loading…',
  size = 80,
  className = '',
}: {
  label?: string;
  size?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-1 ${className}`}>
      <span className="motion-safe:animate-pulse">
        <Logo kind="icon" tone="for-dark-bg" height={size} alt="" />
      </span>
      <span className="text-xs font-medium uppercase tracking-wide text-sky/80">{label}</span>
    </div>
  );
}

/** The loader centred over a page (used by the route loading.tsx skeletons). */
export function BrandLoaderOverlay({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center">
      <div className="rounded-container border border-sky/15 bg-page/80 px-8 py-6 backdrop-blur-md">
        <BrandLoader label={label} />
      </div>
    </div>
  );
}
