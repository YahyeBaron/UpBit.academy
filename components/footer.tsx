'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import Logo from './logo';
import { ArrowUp, Sparkles } from 'lucide-react';
import { BRAND } from '@/lib/brand';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      id="footer"
      className="relative text-white overflow-hidden border-t border-[#A8D8FF]/15 bg-[#050914]"
    >
      {/* ── Top CTA Banner ── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-12 sm:pb-14">
        <div
          className="relative overflow-hidden rounded-3xl p-8 sm:p-10 md:p-14 text-center border border-[#A8D8FF]/25 bg-[#0A1124]"
          style={{
            boxShadow: '0 20px 60px rgba(5, 9, 20, 0.85), inset 0 1px 0 rgba(168, 216, 255, 0.14)',
          }}
        >
          {/* Ambient Ice Blue Corner Glows */}
          <div
            className="absolute top-0 right-0 w-72 h-72 rounded-full pointer-events-none blur-[100px]"
            style={{ background: 'rgba(168, 216, 255, 0.14)' }}
          />
          <div
            className="absolute bottom-0 left-0 w-72 h-72 rounded-full pointer-events-none blur-[100px]"
            style={{ background: 'rgba(168, 216, 255, 0.12)' }}
          />

          <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#A8D8FF]/35 bg-[#A8D8FF]/10 text-xs font-bold uppercase tracking-widest text-[#A8D8FF] mb-5">
              <Sparkles size={13} /> The AI-Native Full-Stack Engineer
            </div>

            <h3 className="text-3xl sm:text-4xl md:text-5xl font-bold font-space-grotesk text-white mb-4 tracking-tight">
              Become an{' '}
              <span className="text-[#A8D8FF]">
                AI-Native Full-Stack Engineer
              </span>
            </h3>

            <p className="text-white/75 text-sm sm:text-base max-w-2xl mb-8 leading-relaxed">
              Go from your first web page to production apps and autonomous AI agents. Four semesters over 12 months, four real projects, one portfolio employers can see.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/login"
                className="footer-cta-primary is-chamfer inline-flex items-center gap-2 px-9 py-3.5 text-base font-bold text-white bg-[#FF4D5A] hover:bg-[#E63B48] transition-colors"
                style={{ textDecoration: 'none' }}
              >
                Apply Now &rarr;
              </Link>
              <Link
                href="/courses"
                className="footer-cta-secondary is-chamfer inline-flex items-center gap-2 px-8 py-3.5 text-base font-semibold text-[#050914] bg-white hover:bg-[#A8D8FF] transition-colors"
                style={{ textDecoration: 'none' }}
              >
                Browse Curriculum
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Footer Columns ── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14 border-t border-[#A8D8FF]/15">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-10 mb-12">
          {/* Brand Info */}
          <div className="sm:col-span-2 space-y-4">
            <Link href="/" className="inline-block no-underline">
              <Logo variant="full" surface="dark" imageSize={44} />
            </Link>
            <p className="max-w-sm text-white/70 text-sm leading-relaxed">
              BitScholar Academy trains AI-native full-stack engineers: modern web, backend, DevOps and AI engineering, learned by building real projects.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A8D8FF] bg-[#A8D8FF]/10 border border-[#A8D8FF]/30 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-[#FF4D5A] animate-pulse" />
              Admissions Open
            </div>
          </div>

          {/* Curriculum Links */}
          <div>
            <h4 className="font-space-grotesk font-bold text-sm uppercase tracking-wider text-[#A8D8FF] mb-4">
              Curriculum
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/courses" className="text-white hover:text-[#A8D8FF] font-medium transition-colors">
                  All Courses
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className="text-white hover:text-[#A8D8FF] font-medium transition-colors">
                  12-Month Roadmap
                </Link>
              </li>
              <li>
                <Link href="/instructors" className="text-white hover:text-[#A8D8FF] font-medium transition-colors">
                  Faculty &amp; Mentors
                </Link>
              </li>
              <li>
                <Link href="/#blog" className="text-white hover:text-[#A8D8FF] font-medium transition-colors">
                  Blog &amp; Insights
                </Link>
              </li>
            </ul>
          </div>

          {/* Programs */}
          <div>
            <h4 className="font-space-grotesk font-bold text-sm uppercase tracking-wider text-[#A8D8FF] mb-4">
              Programs
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/courses" className="text-white hover:text-[#A8D8FF] font-medium transition-colors">
                  AI-Native Full-Stack Engineer
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className="text-white hover:text-[#A8D8FF] font-medium transition-colors">
                  Curriculum Roadmap
                </Link>
              </li>
              <li>
                <Link href="/courses" className="text-white hover:text-[#A8D8FF] font-medium transition-colors">
                  All Courses
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-white hover:text-[#A8D8FF] font-medium transition-colors">
                  Student Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Social / Connect */}
          <div>
            <h4 className="font-space-grotesk font-bold text-sm uppercase tracking-wider text-[#A8D8FF] mb-4">
              Connect
            </h4>
            <div className="flex flex-wrap gap-2.5">
              {[
                { name: 'GitHub', icon: '/assets/github-2.svg', href: 'https://github.com' },
                { name: 'Twitter', icon: '/assets/twitter.svg', href: 'https://twitter.com' },
                { name: 'LinkedIn', icon: '/assets/linkedin-2.svg', href: 'https://linkedin.com' },
                { name: 'YouTube', icon: '/assets/youtube.svg', href: 'https://youtube.com' },
              ].map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 w-10 flex items-center justify-center rounded-xl border border-[#A8D8FF]/25 bg-[#0A1124] hover:border-[#A8D8FF] hover:bg-[#A8D8FF]/15 transition-all p-2.5"
                  title={social.name}
                >
                  <img src={social.icon} alt={social.name} className="w-full h-full opacity-90 hover:opacity-100 invert" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t border-[#A8D8FF]/15 text-xs text-white/70 gap-4">
          <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/" className="footer-bottom-link text-white hover:text-[#A8D8FF] font-medium transition-colors">
              Privacy Policy
            </Link>
            <Link href="/" className="footer-bottom-link text-white hover:text-[#A8D8FF] font-medium transition-colors">
              Terms of Service
            </Link>

            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ y: 0 }}
              onClick={scrollToTop}
              className="group flex items-center gap-1.5 text-[#A8D8FF] hover:text-white font-bold ml-2 cursor-pointer transition-colors"
            >
              <span>Back to top</span>
              <ArrowUp size={14} className="group-hover:-translate-y-1 transition-transform duration-300" />
            </motion.button>
          </div>
        </div>
      </div>
    </footer>
  );
}
