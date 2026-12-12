import { withSentryConfig } from '@sentry/nextjs/config';
import { cspHeaders } from './lib/security/csp.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: [],
  },
  // Exclude the raw HTML templates folder from webpack's file watcher so it
  // never serialises the large HTML string into its pack cache.
  webpack(config) {
    config.watchOptions = {
      ...config.watchOptions,
      ignored: ['**/node_modules/**', '**/.next/**', '**/templates/**'],
    };
    return config;
  },
  // Standalone output for Docker container (enabled via NEXT_STANDALONE=true)
  output: process.env.NEXT_STANDALONE === 'true' ? 'standalone' : undefined,
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'utfs.io' },
      { protocol: 'https', hostname: '*.ufs.sh' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'uploadthing.com' },
      { protocol: 'https', hostname: '*.clerk.com' },
      { protocol: 'https', hostname: '*.clerk.dev' },
      { protocol: 'https', hostname: 'img.clerk.com' },
    ],
    // Audit C-1: the Image Optimizer RCE advisories involve SVG/AVIF handling.
    // Next >= 15.5.28 fixes them; these settings are pinned so the optimizer
    // never serves SVG and never renders optimized images inline as documents.
    dangerouslyAllowSVG: false,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // Plan 7 (M-9): Content Security Policy, report-only until CSP_ENFORCE=true.
          ...cspHeaders(),
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // Sentry slugs come from the environment so renaming them in Sentry
  // never requires a code change.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  hideSourceMaps: true,
  disableLogger: true,
  telemetry: false,
});
