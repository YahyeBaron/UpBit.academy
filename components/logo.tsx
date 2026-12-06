import type { CSSProperties } from 'react';
import Image from 'next/image';

export type LogoVariant = 'full' | 'card' | 'wordmark' | 'mark' | 'icon';
export type LogoSurface = 'dark' | 'light';

interface LogoProps {
  className?: string;
  imageSize?: number;
  /** Optional smaller height (in px) on viewports < 640px for slim mobile headers. */
  mobileImageSize?: number;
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
      ratio: 1982 / 530,
      isSvg: true,
    },
    light: {
      src: '/assets/real-logos/bitscholar-logo-transparent-for-light.svg',
      ratio: 1982 / 530,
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
      ratio: 412 / 538,
      isSvg: true,
    },
    light: {
      src: '/assets/real-logos/bitscholar-mark-transparent-for-light.svg',
      ratio: 412 / 538,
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
  imageSize = 36,
  mobileImageSize,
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

  const hasResponsiveHeight = typeof mobileImageSize === 'number' && mobileImageSize !== height;
  const responsiveVars = hasResponsiveHeight
    ? ({
        '--logo-h-mobile': `${mobileImageSize}px`,
        '--logo-h-desktop': `${height}px`,
      } as CSSProperties)
    : undefined;
  const sizeClass = hasResponsiveHeight ? 'logo-responsive-img object-contain shrink-0' : 'object-contain shrink-0';
  const sizeStyle = hasResponsiveHeight ? { width: 'auto' } : { width: 'auto', height: `${height}px` };

  return (
    <div
      className={`inline-flex items-center select-none shrink-0 ${className}`}
      style={responsiveVars}
    >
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
              className={sizeClass}
              style={sizeStyle}
              priority={priority}
            />
          </span>
          <span className="hidden min-[340px]:inline-flex items-center">
            <Image
              src={asset.src}
              alt="BitScholar Academy"
              width={width}
              height={height}
              sizes={`(max-width: 640px) ${Math.round((mobileImageSize ?? height) * asset.ratio)}px, ${width}px`}
              unoptimized={Boolean(asset.isSvg)}
              className={sizeClass}
              style={sizeStyle}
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
          className={`${sizeClass} ${variant === 'card' || variant === 'icon' ? 'rounded-xl' : ''}`}
          style={sizeStyle}
          priority={priority}
        />
      )}
    </div>
  );
};

export default Logo;
