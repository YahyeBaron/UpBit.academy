import { BrandLoaderOverlay } from '@/components/brand-loader';

export default function CourseDetailSkeleton() {
  return (
    <>
    <BrandLoaderOverlay />
    <div className="min-h-screen bg-page text-white selection:bg-sky selection:text-page font-sans animate-pulse">
      <div className="h-16 border-b border-sky/15 bg-page flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky/15" />
          <div className="w-32 h-5 rounded bg-sky/15" />
        </div>
        <div className="flex items-center gap-4">
          <div className="w-20 h-4 rounded bg-white/10" />
          <div className="w-24 h-9 rounded-xl bg-brand-coral/30" />
        </div>
      </div>

      <div className="relative pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
          <div className="lg:col-span-2 space-y-6">
            <div className="w-28 h-6 rounded-full bg-sky/20 border border-sky/30" />
            <div className="h-12 w-3/4 rounded-xl bg-white/10" />
            <div className="h-6 w-full rounded bg-white/10" />
            <div className="h-6 w-5/6 rounded bg-white/10" />

            <div className="flex items-center gap-6 pt-4 border-t border-sky/15">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-white/10" />
                <div className="space-y-2">
                  <div className="w-24 h-4 rounded bg-white/10" />
                  <div className="w-32 h-3 rounded bg-white/10" />
                </div>
              </div>
              <div className="w-24 h-5 rounded bg-white/10" />
            </div>

            <div className="pt-8 space-y-4">
              <div className="h-8 w-48 rounded bg-white/10" />
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 rounded-container bg-panel border border-sky/15" />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 rounded-container bg-panel border border-sky/15 p-6 space-y-6">
            <div className="aspect-video w-full rounded-container bg-white/10" />
            <div className="h-10 w-32 rounded bg-white/10" />
            <div className="h-12 w-full rounded-xl bg-brand-coral/30" />
            <div className="space-y-3 pt-4 border-t border-sky/15">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-4 w-full rounded bg-white/10" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
