import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { PostHogProvider } from '@/components/PostHogProvider';
import SmoothScroll from '@/components/smooth-scroll';
import { BRAND } from '@/lib/brand';
import './globals.css';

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
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: `The AI-Native Full-Stack Engineer | ${BRAND.name}`,
    description:
      'From your first web page to production apps and autonomous AI agents: 12 months, 4 semesters, 4 real projects.',
    url: BRAND.url,
    siteName: BRAND.name,
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Space+Grotesk:wght@300..700&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/assets/css/lenis.css" />
      </head>
      <body className="bg-[#050914] text-white antialiased selection:bg-[#A8D8FF] selection:text-[#050914]">
        <ClerkProvider>
          <PostHogProvider>
            <SmoothScroll>{children}</SmoothScroll>
          </PostHogProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
