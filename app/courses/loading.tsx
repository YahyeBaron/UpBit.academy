import { BrandLoaderOverlay } from '@/components/brand-loader';

export default function CoursesCatalogSkeleton() {
  return (
    <>
    <BrandLoaderOverlay />
    <div className="min-h-screen bg-page text-white font-sans animate-pulse">
      <div className="h-16 border-b border-sky/15 bg-page px-6 flex items-center justify-between">
        <div className="w-32 h-6 rounded bg-sky/15" />
        <div className="w-24 h-8 rounded-lg bg-sky/15" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-4 text-center max-w-2xl mx-auto">
          <div className="h-10 w-3/4 mx-auto rounded-xl bg-white/10" />
          <div className="h-5 w-1/2 mx-auto rounded bg-white/10" />
          <div className="h-12 w-full rounded-container bg-panel border border-sky/15 mt-6" />
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="w-28 h-9 rounded-xl bg-panel border border-sky/15 shrink-0" />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-container bg-panel border border-sky/15 p-5 space-y-4">
              <div className="aspect-video w-full rounded-container bg-white/10" />
              <div className="w-24 h-4 rounded-full bg-sky/20" />
              <div className="w-5/6 h-6 rounded bg-white/10" />
              <div className="w-full h-4 rounded bg-white/10" />
              <div className="flex items-center justify-between pt-4 border-t border-sky/15">
                <div className="w-20 h-5 rounded bg-white/10" />
                <div className="w-16 h-5 rounded bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    </>
  );
}
