import Image from 'next/image';
import { getCourseImageUrl, thumbnailTitle, usesGeneratedThumbnail } from '@/lib/course-image';
import { cn } from '@/lib/cn';

/**
 * Course thumbnail (UI plan 5.6, signature 3 and 4). A course with its own uploaded image
 * shows that image. Otherwise it gets the generated template: navy field, the series as a
 * label after the coral square, the week numeral large, and the title. Everything comes
 * from the course data. It fills its parent, so give the parent a size (e.g. aspect-video).
 * Text scales with the tile through container query units.
 */
export function CourseThumbnail({
  course,
  className,
  sizes = '(min-width: 1024px) 33vw, 100vw',
  showSeries = true,
}: {
  course: { title: string; image?: string | null; seriesName?: string | null; seriesOrder?: number | null };
  className?: string;
  sizes?: string;
  /** Off where the page already names the series next to the tile. */
  showSeries?: boolean;
}) {
  if (!usesGeneratedThumbnail(course.image)) {
    return (
      <Image src={getCourseImageUrl(course.image)} alt="" fill sizes={sizes} className={cn('object-cover', className)} />
    );
  }

  const series = course.seriesName?.trim();
  const numeral = series && typeof course.seriesOrder === 'number' ? String(course.seriesOrder).padStart(2, '0') : null;

  return (
    <div
      aria-hidden
      className={cn('absolute inset-0 @container overflow-hidden bg-brand-navy text-white', className)}
    >
      <div className="flex h-full flex-col justify-between p-[6cqw]">
      <span className={cn('flex items-center gap-[2cqw] min-w-0 font-heading font-bold uppercase tracking-[0.08em] text-white/70 text-[max(9px,3.6cqw)] leading-none', !showSeries && 'invisible')}>
        <span className="inline-block size-[2.4cqw] min-w-1.5 min-h-1.5 shrink-0 bg-brand-coral" />
        <span className="truncate">{series || 'BitScholar Academy'}</span>
      </span>
      <span className="flex items-end justify-between gap-[4cqw]">
        <span className="font-heading font-bold leading-[1.05] text-[max(11px,6.4cqw)] line-clamp-3 max-w-[62%]">
          {thumbnailTitle(course.title, numeral)}
        </span>
        {numeral && (
          <span className="font-heading font-bold leading-[0.8] tracking-[-0.04em] tabular-nums text-[30cqw] text-white/90">
            {numeral}
          </span>
        )}
      </span>
      </div>
    </div>
  );
}
