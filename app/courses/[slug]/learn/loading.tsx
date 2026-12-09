import { BrandLoaderOverlay } from '@/components/brand-loader';

export default function LearnPlayerSkeleton() {
  return (
    <>
    <BrandLoaderOverlay />
    <div className="min-h-screen bg-page text-white font-sans animate-pulse flex flex-col">
      <div className="h-16 border-b border-sky/15 bg-page px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-20 h-8 rounded-lg bg-panel" />
          <div className="w-48 h-5 rounded bg-panel hidden sm:block" />
        </div>
        <div className="flex items-center gap-3">
          <div className="w-24 h-4 rounded bg-panel" />
          <div className="w-8 h-8 rounded-lg bg-panel" />
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <div className="flex-1 flex flex-col space-y-4 p-4">
          <div className="aspect-video w-full rounded-container bg-panel border border-sky/15 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-sky/20" />
          </div>

          <div className="h-12 rounded-xl bg-panel border border-sky/15 flex items-center justify-between px-4">
            <div className="w-32 h-6 rounded bg-white/10" />
            <div className="flex gap-2">
              <div className="w-20 h-7 rounded-lg bg-white/10" />
              <div className="w-24 h-7 rounded-lg bg-brand-coral/40" />
            </div>
          </div>

          <div className="space-y-4 pt-4">
            <div className="flex gap-6 border-b border-sky/15 pb-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-20 h-5 rounded bg-white/10" />
              ))}
            </div>
            <div className="w-3/4 h-7 rounded bg-white/10" />
            <div className="w-full h-4 rounded bg-white/10" />
            <div className="w-5/6 h-4 rounded bg-white/10" />
          </div>
        </div>

        <div className="w-full lg:w-96 border-l border-sky/15 bg-panel p-4 space-y-4">
          <div className="h-6 w-40 rounded bg-white/10" />
          <div className="h-2 w-full rounded-full bg-white/10" />
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-page border border-sky/15" />
            ))}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
