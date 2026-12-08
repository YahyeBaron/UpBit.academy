import Logo from '@/components/logo';

/**
 * Brand watermark over course video (brand kit 03-Icon, one-colour white, low opacity).
 * Sits above the player in its corner and never blocks clicks. Not shown in native fullscreen.
 */
export default function VideoWatermark() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 z-10 opacity-35">
      <Logo kind="icon" tone="one-colour-white" height={28} alt="" />
    </div>
  );
}
