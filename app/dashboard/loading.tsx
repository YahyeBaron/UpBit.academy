import { BrandLoaderOverlay } from '@/components/brand-loader';

export default function DashboardSkeleton() {
  return (
    <>
    <BrandLoaderOverlay />
    <div className="min-h-screen bg-page text-white font-sans animate-pulse">
      <div className="h-16 border-b border-sky/15 bg-page px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky/15" />
          <div className="w-40 h-5 rounded bg-sky/15" />
        </div>
        <div className="w-10 h-10 rounded-full bg-sky/15" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="h-36 rounded-container bg-panel border border-sky/15 p-8 space-y-3">
          <div className="w-64 h-7 rounded-lg bg-sky/15" />
          <div className="w-96 max-w-full h-4 rounded bg-white/10" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-6 rounded-container bg-panel border border-sky/15 space-y-3">
              <div className="w-8 h-8 rounded-lg bg-sky/15" />
              <div className="w-20 h-6 rounded bg-white/15" />
              <div className="w-32 h-3 rounded bg-white/10" />
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <div className="w-44 h-6 rounded bg-white/15" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-container bg-panel border border-sky/15 p-5 space-y-4">
                <div className="aspect-video w-full rounded-xl bg-white/10" />
                <div className="w-3/4 h-5 rounded bg-white/15" />
                <div className="w-1/2 h-4 rounded bg-white/10" />
                <div className="h-2 w-full rounded-full bg-white/10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
