'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton, useUser, ClerkLoaded, ClerkLoading } from '@clerk/nextjs';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from '@/components/logo';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();

  const drawerVisible = isOpen && openForPath === pathname;

  const isHome = pathname === '/';
  const isCourses = pathname.startsWith('/courses');
  const isRoadmap = pathname.startsWith('/roadmap');
  const isBlog = pathname.startsWith('/blog') || pathname.includes('#blog');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleDrawer = () => {
    if (drawerVisible) {
      setIsOpen(false);
      setOpenForPath(null);
    } else {
      setIsOpen(true);
      setOpenForPath(pathname);
    }
  };

  const closeDrawer = () => {
    setIsOpen(false);
    setOpenForPath(null);
  };

  const navLinks = [
    { href: isHome ? '#header' : '/', label: 'Home', active: isHome },
    { href: isHome ? '#courses' : '/courses', label: 'Category', active: isCourses },
    { href: isHome ? '#roadmap' : '/roadmap', label: 'Roadmap', active: isRoadmap },
    { href: isHome ? '#blog' : '/#blog', label: 'Blog & Insights', active: isBlog },
  ];

  return (
    <>
      <header
        role="banner"
        className="site-floating-nav"
        style={{
          backgroundColor: scrolled ? 'rgba(5, 9, 20, 0.96)' : 'rgba(10, 17, 36, 0.88)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(168, 216, 255, 0.22)',
          borderRadius: '9999px',
          boxShadow: scrolled
            ? '0 16px 40px -10px rgba(5, 9, 20, 0.9), 0 0 0 1px rgba(168, 216, 255, 0.12) inset'
            : '0 10px 32px -8px rgba(5, 9, 20, 0.7), 0 0 0 1px rgba(168, 216, 255, 0.08) inset',
          padding: '8px 14px 8px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'background-color 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease',
        }}
      >
        {/* Brand Logo */}
        <Link
          href="/"
          aria-label="BitScholar Academy Home"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <Logo variant="full" surface="dark" imageSize={38} responsiveCompact />
        </Link>

        {/* Navigation Links - Desktop (lg+) */}
        <nav
          role="navigation"
          aria-label="Primary"
          className="site-desktop-nav hidden lg:flex items-center gap-3.5 mx-4 bg-transparent border-0 p-0"
        >
          {navLinks.map((item) => {
            if (item.active) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  style={{
                    textDecoration: 'none',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    color: '#050914',
                    backgroundColor: '#A8D8FF',
                    border: '1px solid #A8D8FF',
                    borderRadius: '9999px',
                    padding: '6px 18px',
                    whiteSpace: 'nowrap',
                    lineHeight: 1.2,
                    boxShadow: '0 2px 10px rgba(168, 216, 255, 0.25)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                style={{
                  textDecoration: 'none',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  color: 'rgba(255, 255, 255, 0.82)',
                  background: 'transparent',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderRadius: 0,
                  padding: '6px 12px',
                  transition: 'color 0.2s ease',
                  whiteSpace: 'nowrap',
                  lineHeight: 1.2,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#A8D8FF';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'rgba(255, 255, 255, 0.82)';
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Buttons & Phone Icon */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          {/* Secondary CTA: Download FDE Jobs Report (Midnight Navy + Ice Blue border) */}
          <div
            className="hidden xl:inline-flex items-center justify-center p-[1px] bg-[#A8D8FF]/45 transition-colors hover:bg-[#A8D8FF]"
            style={{
              position: 'relative',
              clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
              WebkitClipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
            }}
          >
            <a
              href={isHome ? '#modal-aim-report' : '/#header'}
              data-modal-trigger="modal-aim-report"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '9px 18px',
                backgroundColor: '#050914',
                color: '#FFFFFF',
                fontSize: '0.85rem',
                fontWeight: 600,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                lineHeight: 1,
                clipPath: 'polygon(9.5px 0, 100% 0, 100% calc(100% - 9.5px), calc(100% - 9.5px) 100%, 0 100%, 0 9.5px)',
                WebkitClipPath: 'polygon(9.5px 0, 100% 0, 100% calc(100% - 9.5px), calc(100% - 9.5px) 100%, 0 100%, 0 9.5px)',
                cursor: 'pointer',
                transition: 'background-color 0.2s ease',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#0A1124'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#050914'; }}
            >
              Download FDE Jobs Report
            </a>
          </div>

          {/* Primary CTA: Hot Coral button or Dashboard */}
          {isLoaded && isSignedIn ? (
            <div className="hidden sm:inline-flex items-center gap-2.5">
              <Link
                href="/dashboard"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '9px 20px',
                  backgroundColor: '#FFFFFF',
                  color: '#050914',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  lineHeight: 1,
                  clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                  WebkitClipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                }}
              >
                Dashboard
              </Link>
              <ClerkLoaded>
                <UserButton
                  appearance={{
                    elements: {
                      avatarBox: {
                        width: '36px',
                        height: '36px',
                        border: '2px solid #A8D8FF',
                        borderRadius: '50%',
                      },
                    },
                  }}
                />
              </ClerkLoaded>
              <ClerkLoading>
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(168, 216, 255, 0.2)' }} />
              </ClerkLoading>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-[#E63B48]"
              style={{
                padding: '9px 22px',
                backgroundColor: '#FF4D5A',
                color: '#FFFFFF',
                fontSize: '0.875rem',
                fontWeight: 700,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                lineHeight: 1,
                clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                WebkitClipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
              }}
            >
              Apply Now &rarr;
            </Link>
          )}

          {/* Circular Phone Icon Button (Hot Coral) */}
          <a
            href="tel:+252634718722"
            data-modal-trigger="modal-contact"
            aria-label="Call UpBit Academy"
            title="Call Us: +252 63 4718722"
            className="inline-flex items-center justify-center cursor-pointer flex-shrink-0 transition-transform duration-200 hover:scale-105"
            style={{
              width: '40px',
              minWidth: '40px',
              height: '40px',
              minHeight: '40px',
              borderRadius: '50%',
              backgroundColor: '#FF4D5A',
              color: '#FFFFFF',
              boxShadow: '0 4px 16px rgba(255, 77, 90, 0.45)',
              textDecoration: 'none',
              border: 'none',
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ display: 'block' }}
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </a>

          {/* Mobile Hamburger Button (< lg) */}
          <button
            type="button"
            onClick={toggleDrawer}
            className="mobile-drawer-btn inline-flex lg:hidden items-center justify-center p-2 rounded-full text-white hover:bg-[#A8D8FF]/15 transition-colors border-0 bg-transparent cursor-pointer shrink-0"
            aria-label="Toggle Navigation Menu"
            aria-expanded={drawerVisible}
          >
            <img
              src={drawerVisible ? '/assets/images/6adafc8ee717813214025d60_Cross.svg' : '/assets/images/6adafc8e60841bdf28c2d4f4_Icon.svg'}
              alt=""
              style={{ width: '24px', height: '24px', display: 'block' }}
            />
          </button>
        </div>
      </header>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {drawerVisible && (
          <motion.div
            key="mobile-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden fixed inset-0 z-[998] bg-[#050914]/60 backdrop-blur-xs"
            onClick={closeDrawer}
            aria-hidden="true"
          />
        )}
        {drawerVisible && (
          <motion.div
            key="mobile-drawer"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="lg:hidden"
            style={{
              position: 'fixed',
              top: '5.2rem',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '92%',
              maxWidth: '1280px',
              maxHeight: 'calc(100vh - 6.25rem)',
              overflowY: 'auto',
              zIndex: 999,
              backgroundColor: 'rgba(5, 9, 20, 0.98)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(168, 216, 255, 0.25)',
              borderRadius: '24px',
              boxShadow: '0 20px 50px rgba(5, 9, 20, 0.95)',
              padding: '20px 24px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {navLinks.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={closeDrawer}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 0',
                    borderBottom: '1px solid rgba(168, 216, 255, 0.12)',
                    color: item.active ? '#FFFFFF' : 'rgba(255, 255, 255, 0.72)',
                    textDecoration: 'none',
                    fontSize: '1.05rem',
                    fontFamily: 'Space Grotesk, sans-serif',
                    fontWeight: item.active ? 700 : 500,
                  }}
                >
                  <span>{item.label}</span>
                  {item.active && (
                    <span style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: '9999px', backgroundColor: '#A8D8FF', color: '#050914', fontWeight: 700 }}>
                      Current
                    </span>
                  )}
                </Link>
              ))}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '10px' }}>
                <a
                  href={isHome ? '#modal-aim-report' : '/#header'}
                  data-modal-trigger="modal-aim-report"
                  onClick={closeDrawer}
                  style={{
                    textAlign: 'center',
                    textDecoration: 'none',
                    width: '100%',
                    padding: '12px',
                    backgroundColor: '#0A1124',
                    border: '1px solid rgba(168, 216, 255, 0.4)',
                    color: '#FFFFFF',
                    fontWeight: 600,
                    clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                  }}
                >
                  Download FDE Jobs Report
                </a>

                {isLoaded && isSignedIn ? (
                  <Link
                    href="/dashboard"
                    onClick={closeDrawer}
                    style={{
                      textAlign: 'center',
                      textDecoration: 'none',
                      width: '100%',
                      padding: '12px',
                      backgroundColor: '#FFFFFF',
                      color: '#050914',
                      fontWeight: 700,
                      clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                    }}
                  >
                    Dashboard
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    onClick={closeDrawer}
                    style={{
                      textAlign: 'center',
                      textDecoration: 'none',
                      width: '100%',
                      padding: '12px',
                      backgroundColor: '#FF4D5A',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                    }}
                  >
                    Apply Now &rarr;
                  </Link>
                )}

                <a
                  href="tel:+252634718722"
                  onClick={closeDrawer}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '12px',
                    borderRadius: '12px',
                    backgroundColor: '#FF4D5A',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    textDecoration: 'none',
                    fontFamily: 'Space Grotesk, sans-serif',
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>Call Us (+252 63 4718722)</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
