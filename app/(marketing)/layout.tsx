import type { ReactNode } from 'react';
import Navbar from '@/components/navbar';
import Footer from '@/components/footer';

export default function MarketingLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-[#050914] text-white">
      {/* Marketing stylesheets scoped strictly to the homepage layout */}
      <link href="/assets/css/webflow.css" rel="stylesheet" type="text/css" />
      <link href="/assets/css/swiper-bundle.min.css" rel="stylesheet" type="text/css" />
      <link href="/assets/css/upbit-theme.css" rel="stylesheet" type="text/css" />

      {/* Single, unified public marketing navbar */}
      <Navbar />

      {/* Main page content landmark */}
      <main id="main-content" className="w-full overflow-x-clip">
        {children}
      </main>

      {/* Single, unified public footer */}
      <Footer />
    </div>
  );
}
