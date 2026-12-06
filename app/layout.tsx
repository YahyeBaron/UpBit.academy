import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { PostHogProvider } from '@/components/PostHogProvider';
import SmoothScroll from '@/components/smooth-scroll';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#141C3A',
};

export const metadata: Metadata = {
  title: 'UpBit Academy | Become a Forward Deployed Engineer with IIT Certification',
  description:
    "UpBit Academy is the world's first structured platform focused on training Forward Deployed Engineers. Solve real business problems, build client-ready AI systems, and boost your chances of landing top UpBit roles.",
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
    title: 'Forward Deployed Engineer (UpBit) Live Course | IIT Certification',
    description:
      'Live Forward Deployed Engineering & Applied AI live course with UpBit Lab & 4 phase curriculum with mentorship.',
    url: 'https://upbit.academy',
    siteName: 'UpBit Academy',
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
