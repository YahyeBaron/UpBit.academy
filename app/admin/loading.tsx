import { BrandLoaderOverlay } from '@/components/brand-loader';

export default function AdminLoadingSkeleton() {
  return (
    <>
    <BrandLoaderOverlay />
    <div className="min-h-screen bg-page text-white font-sans animate-pulse flex">
      <div className="w-64 border-r border-sky/15 p-6 space-y-6 hidden md:block shrink-0">
        <div className="w-32 h-7 rounded bg-white/10" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 rounded-xl bg-panel" />
          ))}
        </div>
      </div>

      <div className="flex-1 p-8 space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="w-48 h-8 rounded-lg bg-white/10" />
            <div className="w-64 h-4 rounded bg-white/10" />
          </div>
          <div className="w-32 h-10 rounded-xl bg-brand-coral/40" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-container bg-panel border border-sky/15 space-y-3">
              <div className="w-24 h-4 rounded bg-white/10" />
              <div className="w-16 h-8 rounded bg-white/10" />
            </div>
          ))}
        </div>

        <div className="rounded-container bg-panel border border-sky/15 p-6 space-y-4">
          <div className="w-40 h-6 rounded bg-white/10" />
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-page" />
            ))}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
