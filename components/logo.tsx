import Image from 'next/image';

export type LogoVariant = 'full' | 'card' | 'wordmark' | 'mark' | 'icon';
export type LogoSurface = 'dark' | 'light';

interface LogoProps {
  className?: string;
  imageSize?: number;
  variant?: LogoVariant;
  surface?: LogoSurface;
  /** Shows compact geometric mark below 340px and full horizontal lockup above. */
  responsiveCompact?: boolean;
  priority?: boolean;
}

interface LogoAssetSpec {
  src: string;
  ratio: number;
  isSvg?: boolean;
}

const LOGO_ASSETS: Record<LogoVariant, Record<LogoSurface, LogoAssetSpec>> = {
  full: {
    dark: {
      src: '/assets/real-logos/bitscholar-logo-transparent-for-dark.svg',
      ratio: 1896 / 530,
      isSvg: true,
    },
    light: {
      src: '/assets/real-logos/bitscholar-logo-transparent-for-light.svg',
      ratio: 1896 / 530,
      isSvg: true,
    },
  },
  card: {
    dark: {
      src: '/assets/real-logos/bitscholar-logo-card-HQ.png',
      ratio: 3, // 6000x2000
    },
    light: {
      src: '/assets/real-logos/bitscholar-logo-card-HQ.png',
      ratio: 3, // self-contained dark navy card safe on light surfaces too
    },
  },
  wordmark: {
    dark: {
      src: '/assets/real-logos/bitscholar-name-transparent-for-dark.svg',
      ratio: 902 / 312,
      isSvg: true,
    },
    light: {
      src: '/assets/real-logos/bitscholar-name-transparent-for-light.svg',
      ratio: 902 / 312,
      isSvg: true,
    },
  },
  mark: {
    dark: {
      src: '/assets/real-logos/bitscholar-mark-transparent-for-dark.svg',
      ratio: 408 / 536,
      isSvg: true,
    },
    light: {
      src: '/assets/real-logos/bitscholar-mark-transparent-for-light.svg',
      ratio: 408 / 536,
      isSvg: true,
    },
  },
  icon: {
    dark: {
      src: '/assets/real-logos/bitscholar-mark-icon-HQ.png',
      ratio: 1, // 4096x4096
    },
    light: {
      src: '/assets/real-logos/bitscholar-mark-icon-HQ.png',
      ratio: 1, // self-contained rounded #141C3A card icon
    },
  },
};

const Logo = ({
  className = '',
  imageSize = 38,
  variant = 'full',
  surface = 'dark',
  responsiveCompact = false,
  priority = true,
}: LogoProps) => {
  const asset = LOGO_ASSETS[variant][surface];
  const height = imageSize;
  const width = Math.max(1, Math.round(height * asset.ratio));

  const compactMark = LOGO_ASSETS.mark[surface];
  const compactWidth = Math.max(1, Math.round(height * compactMark.ratio));

  return (
    <div className={`inline-flex items-center select-none shrink-0 ${className}`}>
      {responsiveCompact && variant !== 'mark' && variant !== 'icon' ? (
        <>
          <span className="inline-flex min-[340px]:hidden items-center">
            <Image
              src={compactMark.src}
              alt="BitScholar Academy"
              width={compactWidth}
              height={height}
              sizes={`${compactWidth}px`}
              unoptimized={Boolean(compactMark.isSvg)}
              className="object-contain shrink-0"
              style={{ width: 'auto', height: `${height}px` }}
              priority={priority}
            />
          </span>
          <span className="hidden min-[340px]:inline-flex items-center">
            <Image
              src={asset.src}
              alt="BitScholar Academy"
              width={width}
              height={height}
              sizes={`(max-width: 640px) ${width}px, ${Math.round(width * 1.25)}px`}
              unoptimized={Boolean(asset.isSvg)}
              className="object-contain shrink-0"
              style={{ width: 'auto', height: `${height}px` }}
              priority={priority}
            />
          </span>
        </>
      ) : (
        <Image
          src={asset.src}
          alt="BitScholar Academy"
          width={width}
          height={height}
          sizes={`${width}px`}
          unoptimized={Boolean(asset.isSvg)}
          className={`object-contain shrink-0 ${variant === 'card' || variant === 'icon' ? 'rounded-xl' : ''}`}
          style={{ width: 'auto', height: `${height}px` }}
          priority={priority}
        />
      )}
    </div>
  );
};

export default Logo;
