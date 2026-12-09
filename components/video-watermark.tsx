import Image from 'next/image';
import { BRAND } from '@/lib/brand';

/**
 * Brand watermark over course video: the kit's ready-made watermark
 * (09-Social-Media/Video-Watermark, white icon at 60% opacity, clear space built in).
 * Sits in the player's top-right corner and never blocks clicks. Not shown in native fullscreen.
 */
export default function VideoWatermark() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute right-2 top-2 z-10">
      <Image src={BRAND.logos.videoWatermark} alt="" width={48} height={48} unoptimized draggable={false} />
    </div>
  );
}
