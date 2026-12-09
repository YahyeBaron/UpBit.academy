'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton, useUser, ClerkLoaded, ClerkLoading } from '@clerk/nextjs';
import { motion, AnimatePresence } from 'framer-motion';
import Logo, { HeaderLogo } from '@/components/logo';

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
    { href: isHome ? '#courses' : '/courses', label: 'Courses', active: isCourses },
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
          // The logo carries its own clear space (half the icon height on every side).
          padding: '0 14px 0 4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'background-color 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease',
        }}
      >
        {/* Brand Logo */}
        <Link
          href="/"
          aria-label="BitScholar Academy home"
          className="hit-44"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <HeaderLogo tone="for-dark-bg" />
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
                    color: 'var(--color-page)',
                    backgroundColor: 'var(--color-sky)',
                    border: '1px solid var(--color-sky)',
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
                  e.currentTarget.style.color = 'var(--color-sky)';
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
                  backgroundColor: 'var(--color-brand-white)',
                  color: 'var(--color-page)',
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
                        border: '2px solid var(--color-sky)',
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
              className="hidden sm:inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-brand-coral-hover"
              style={{
                padding: '9px 22px',
                backgroundColor: 'var(--color-brand-coral)',
                color: 'var(--color-brand-navy)',
                fontSize: '0.875rem',
                fontWeight: 700,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                lineHeight: 1,
                clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                WebkitClipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
              }}
            >
              Apply now &rarr;
            </Link>
          )}

          {/* Circular Phone Icon Button (Subtle Midnight Navy + Ice Blue) */}
          <a
            href="tel:+252634718722"
            data-modal-trigger="modal-contact"
            aria-label="Call BitScholar Academy"
            title="Call us: +252 63 4718722"
            className="navbar-phone-btn hit-44 inline-flex items-center justify-center cursor-pointer flex-shrink-0 transition-colors duration-200 hover:bg-panel-raised"
            style={{
              borderRadius: '50%',
              backgroundColor: 'rgba(10, 17, 36, 0.92)',
              color: 'var(--color-sky)',
              border: '1px solid rgba(168, 216, 255, 0.35)',
              boxShadow: '0 2px 10px rgba(5, 9, 20, 0.45)',
              textDecoration: 'none',
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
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
            className="mobile-drawer-btn hit-44 inline-flex lg:hidden items-center justify-center w-[34px] h-[34px] rounded-full text-white hover:bg-sky/15 transition-colors border-0 bg-transparent cursor-pointer shrink-0"
            aria-label="Toggle navigation menu"
            aria-expanded={drawerVisible}
          >
            <img
              src={drawerVisible ? '/assets/images/6adafc8ee717813214025d60_Cross.svg' : '/assets/images/6adafc8e60841bdf28c2d4f4_Icon.svg'}
              alt=""
              style={{ width: '21px', height: '21px', display: 'block' }}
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
            className="lg:hidden fixed inset-0 z-[998] bg-page/60 backdrop-blur-xs"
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
            className="lg:hidden top-[4.1rem] sm:top-[5rem]"
            style={{
              position: 'fixed',
              // Centred without a transform: framer-motion's y animation owns `transform`.
              left: 0,
              right: 0,
              margin: '0 auto',
              width: '94%',
              maxWidth: '1280px',
              maxHeight: 'calc(100vh - 5.5rem)',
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
              {/* Full logo in the mobile drawer (the header shows only the icon below 640px) */}
              <Link href="/" onClick={closeDrawer} aria-label="BitScholar Academy home" style={{ alignSelf: 'flex-start' }}>
                <Logo kind="horizontal" tone="for-dark-bg" width={160} />
              </Link>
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
                    color: item.active ? 'var(--color-brand-white)' : 'rgba(255, 255, 255, 0.72)',
                    textDecoration: 'none',
                    fontSize: '1.05rem',
                    fontFamily: 'var(--font-heading)',
                    fontWeight: item.active ? 700 : 500,
                  }}
                >
                  <span>{item.label}</span>
                  {item.active && (
                    <span style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: '9999px', backgroundColor: 'var(--color-sky)', color: 'var(--color-page)', fontWeight: 700 }}>
                      Current
                    </span>
                  )}
                </Link>
              ))}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '10px' }}>
                {isLoaded && isSignedIn ? (
                  <Link
                    href="/dashboard"
                    onClick={closeDrawer}
                    style={{
                      textAlign: 'center',
                      textDecoration: 'none',
                      width: '100%',
                      padding: '12px',
                      backgroundColor: 'var(--color-brand-white)',
                      color: 'var(--color-page)',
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
                      backgroundColor: 'var(--color-brand-coral)',
                      color: 'var(--color-brand-navy)',
                      fontWeight: 700,
                      clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                    }}
                  >
                    Apply now &rarr;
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
                    backgroundColor: 'var(--color-brand-coral)',
                    color: 'var(--color-brand-navy)',
                    fontWeight: 700,
                    textDecoration: 'none',
                    fontFamily: 'var(--font-heading)',
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>Call us (+252 63 4718722)</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
