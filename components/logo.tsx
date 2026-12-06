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
  /** Hides the wordmark on ultra-narrow viewports (< 340px) so the emblem still fits cleanly. */
  responsiveCompact?: boolean;
  priority?: boolean;
}

interface LogoAssetSpec {
  src: string;
  ratio: number;
  isSvg?: boolean;
}

const MARK_SPEC: Record<LogoSurface, LogoAssetSpec> = {
  dark: {
    src: '/assets/real-logos/bitscholar-mark-sample-dark.png',
    ratio: 386 / 512,
  },
  light: {
    src: '/assets/real-logos/bitscholar-mark-sample-light.png',
    ratio: 386 / 512,
  },
};

const WORDMARK_SPEC: Record<LogoSurface, LogoAssetSpec> = {
  dark: {
    src: '/assets/real-logos/bitscholar-wordmark-dark.svg',
    ratio: 794 / 199,
    isSvg: true,
  },
  light: {
    src: '/assets/real-logos/bitscholar-wordmark-light.svg',
    ratio: 794 / 199,
    isSvg: true,
  },
};

const STANDALONE_ASSETS: Record<Exclude<LogoVariant, 'full'>, Record<LogoSurface, LogoAssetSpec>> = {
  card: {
    dark: {
      src: '/assets/real-logos/bitscholar-logo-card-HQ.png',
      ratio: 3, // 6000x2000
    },
    light: {
      src: '/assets/real-logos/bitscholar-logo-card-HQ.png',
      ratio: 3,
    },
  },
  wordmark: WORDMARK_SPEC,
  mark: MARK_SPEC,
  icon: {
    dark: {
      src: '/assets/real-logos/bitscholar-mark-icon-HQ.png',
      ratio: 1, // 4096x4096
    },
    light: {
      src: '/assets/real-logos/bitscholar-mark-icon-HQ.png',
      ratio: 1,
    },
  },
};

const Logo = ({
  className = '',
  imageSize = 34,
  mobileImageSize,
  variant = 'full',
  surface = 'dark',
  responsiveCompact = false,
  priority = true,
}: LogoProps) => {
  const height = imageSize;
  const hasResponsiveHeight = typeof mobileImageSize === 'number' && mobileImageSize !== height;

  if (variant === 'full') {
    const mark = MARK_SPEC[surface];
    const wordmark = WORDMARK_SPEC[surface];
    const markWidth = Math.max(1, Math.round(height * mark.ratio));
    const wordmarkHeight = Math.max(1, Math.round(height * 0.68));
    const wordmarkWidth = Math.max(1, Math.round(wordmarkHeight * wordmark.ratio));

    const responsiveVars = hasResponsiveHeight
      ? ({
          '--logo-h-mobile': `${mobileImageSize}px`,
          '--logo-h-desktop': `${height}px`,
          '--wordmark-h-mobile': `${Math.max(1, Math.round(mobileImageSize * 0.68))}px`,
          '--wordmark-h-desktop': `${wordmarkHeight}px`,
        } as CSSProperties)
      : undefined;

    const markClass = hasResponsiveHeight ? 'logo-responsive-img object-contain shrink-0' : 'object-contain shrink-0';
    const wordmarkClass = hasResponsiveHeight ? 'logo-wordmark-responsive-img object-contain shrink-0' : 'object-contain shrink-0';

    return (
      <div
        className={`inline-flex items-center gap-2 sm:gap-2.5 select-none shrink-0 ${className}`}
        style={responsiveVars}
      >
        <Image
          src={mark.src}
          alt="BitScholar Academy"
          width={markWidth}
          height={height}
          sizes={`${markWidth}px`}
          unoptimized
          className={markClass}
          style={hasResponsiveHeight ? { width: 'auto' } : { width: 'auto', height: `${height}px` }}
          priority={priority}
        />
        <span className={responsiveCompact ? 'hidden min-[340px]:inline-flex items-center' : 'inline-flex items-center'}>
          <Image
            src={wordmark.src}
            alt=""
            width={wordmarkWidth}
            height={wordmarkHeight}
            sizes={`${wordmarkWidth}px`}
            unoptimized
            className={wordmarkClass}
            style={hasResponsiveHeight ? { width: 'auto' } : { width: 'auto', height: `${wordmarkHeight}px` }}
            priority={priority}
          />
        </span>
      </div>
    );
  }

  const asset = STANDALONE_ASSETS[variant][surface];
  const width = Math.max(1, Math.round(height * asset.ratio));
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
    </div>
  );
};

export default Logo;
