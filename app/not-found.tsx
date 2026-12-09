import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';
import Logo from '@/components/logo';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-page text-white flex flex-col items-center justify-center p-4 text-center selection:bg-ice selection:text-page">
      <Link href="/" aria-label="BitScholar Academy Home">
        <Logo kind="icon" tone="for-dark-bg" height={88} priority />
      </Link>
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-ice/70">Error 404</p>
      <h1 className="mb-4 text-2xl sm:text-3xl font-extrabold text-white">Page not found</h1>

      <p className="max-w-md text-white/70 text-sm mb-8 leading-relaxed">
        The page or resource you are looking for does not exist, has been moved, or is temporarily unavailable.
      </p>

      <div className="flex flex-wrap gap-4 justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold text-sm transition-all shadow-lg shadow-brand-coral/25"
        >
          <Home size={16} />
          Return home
        </Link>
        <Link
          href="/courses"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-panel hover:bg-panel-raised border border-ice/30 text-white font-bold text-sm transition-all"
        >
          <ArrowLeft size={16} />
          Browse courses
        </Link>
      </div>
    </div>
  );
}
