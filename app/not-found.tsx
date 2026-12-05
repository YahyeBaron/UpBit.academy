import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050914] text-white flex flex-col items-center justify-center p-4 text-center selection:bg-[#A8D8FF] selection:text-[#050914]">
      <div className="relative mb-6">
        <div className="text-9xl font-black tracking-widest text-[#A8D8FF]/15 select-none">404</div>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl sm:text-3xl font-extrabold text-[#A8D8FF]">Page Not Found</span>
        </div>
      </div>

      <p className="max-w-md text-white/70 text-sm mb-8 leading-relaxed">
        The page or resource you are looking for does not exist, has been moved, or is temporarily unavailable.
      </p>

      <div className="flex flex-wrap gap-4 justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-bold text-sm transition-all shadow-lg shadow-[#FF4D5A]/25"
        >
          <Home size={16} />
          Return Home
        </Link>
        <Link
          href="/courses"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0A1124] hover:bg-[#101B36] border border-[#A8D8FF]/30 text-white font-bold text-sm transition-all"
        >
          <ArrowLeft size={16} />
          Browse Courses
        </Link>
      </div>
    </div>
  );
}
