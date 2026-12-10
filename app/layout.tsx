import type { Metadata, Viewport } from 'next';
import { clerkAppearance } from '@/lib/clerk-appearance';
import { Inter } from 'next/font/google';
import localFont from 'next/font/local';
import { ClerkProvider } from '@clerk/nextjs';
import { PostHogProvider } from '@/components/PostHogProvider';
import SmoothScroll from '@/components/smooth-scroll';
import { BRAND } from '@/lib/brand';
import './globals.css';

// Brand fonts: Space Grotesk (headings, labels, numbers) self-hosted from the brand kit's
// 15-Fonts web font, and Inter (body text). Both SIL Open Font License.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const spaceGrotesk = localFont({
  src: '../public/brand/15-Fonts/SpaceGrotesk-Variable-web.woff2',
  weight: '300 700',
  variable: '--font-space-grotesk',
  display: 'swap',
});

const shareImage = {
  url: BRAND.logos.shareImage,
  width: 1200,
  height: 630,
  alt: BRAND.name,
};

export const viewport: Viewport = {
  themeColor: BRAND.themeColor,
};

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  applicationName: BRAND.name,
  title: {
    default: `${BRAND.name} | Become an AI-Native Full-Stack Engineer`,
    template: `%s | ${BRAND.name}`,
  },
  description:
    "Learn to build modern web apps, backends and AI agents. BitScholar Academy's AI-Native Full-Stack Engineer program takes you from HTML, CSS and JavaScript to React, Next.js, Python, Django, DevOps, MCP tools and autonomous agents, with 4 real projects.",
  // Brand kit 08-Favicon-Website/head-snippet.html (all its files are in the site root).
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
    other: [{ rel: 'mask-icon', url: '/safari-pinned-tab.svg', color: BRAND.colors.coral }],
  },
  other: {
    'msapplication-config': '/browserconfig.xml',
    'msapplication-TileColor': BRAND.themeColor,
  },
  openGraph: {
    title: `The AI-Native Full-Stack Engineer | ${BRAND.name}`,
    description:
      'From your first web page to production apps and autonomous AI agents: 12 months, 4 semesters, 4 real projects.',
    url: BRAND.url,
    siteName: BRAND.name,
    type: 'website',
    images: [shareImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: `The AI-Native Full-Stack Engineer | ${BRAND.name}`,
    description:
      'From your first web page to production apps and autonomous AI agents: 12 months, 4 semesters, 4 real projects.',
    images: [shareImage.url],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${spaceGrotesk.variable}`}>
      <head>
        <link rel="stylesheet" href="/assets/css/lenis.css" />
      </head>
      <body className="bg-page font-sans text-white antialiased selection:bg-sky selection:text-page">
        <ClerkProvider
          // Our page already shows the BitScholar logo above Clerk's card, and the Clerk
          // dashboard's application name is not ours to rely on: brand the card in code.
          appearance={clerkAppearance}
          localization={{
            signIn: { start: { title: `Sign in to ${BRAND.name}`, titleCombined: `Sign in to ${BRAND.name}` } },
            signUp: { start: { title: `Create your ${BRAND.name} account`, titleCombined: `Create your ${BRAND.name} account` } },
          }}
        >
          <PostHogProvider>
            <SmoothScroll>{children}</SmoothScroll>
          </PostHogProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
