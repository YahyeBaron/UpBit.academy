'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import Logo from './logo';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Block } from '@/components/ui/surfaces';
import { Label, Marker } from '@/components/ui/marks';
import { BRAND } from '@/lib/brand';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      id="footer"
      className="relative text-white overflow-hidden border-t border-sky/15 bg-page"
    >
      {/* ── Top CTA Banner ── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-12 sm:pb-14">
        <Block className="p-8 sm:p-10 md:p-14 text-center">
          <div className="max-w-3xl mx-auto flex flex-col items-center">
            <Label className="mb-5">Full-stack program</Label>

            <h2 className="font-heading text-h1 font-bold text-white mb-4">
              Become an AI-native full-stack engineer
            </h2>

            <p className="text-white/75 text-body max-w-2xl mb-8">
              Go from your first web page to production apps and autonomous AI agents. Four semesters over 12 months, four real projects, one portfolio employers can see.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <ButtonLink href="/login" className="no-underline">
                Apply now
                <ArrowRight size={16} aria-hidden />
              </ButtonLink>
              <ButtonLink href="/courses" variant="secondary" className="no-underline">
                Browse the curriculum
              </ButtonLink>
            </div>
          </div>
        </Block>
      </div>

      {/* ── Main Footer Columns ── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14 border-t border-sky/15">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-10 mb-12">
          {/* Brand Info */}
          <div className="sm:col-span-2 space-y-4">
            <Link href="/" className="inline-block no-underline">
              <Logo kind="name" tone="for-dark-bg" width={160} />
            </Link>
            <p className="max-w-sm text-white/70 text-sm leading-relaxed">
              BitScholar Academy trains AI-native full-stack engineers: modern web, backend, DevOps and AI engineering, learned by building real projects.
            </p>
            <p className="inline-flex items-center gap-2 text-small font-semibold text-white/80">
              <Marker />
              Admissions open
            </p>
          </div>

          {/* Curriculum Links */}
          <div>
            <p className="font-heading font-bold text-sm uppercase tracking-wider text-sky mb-4">
              Curriculum
            </p>
            <ul className="space-y-0 lg:space-y-2.5 text-sm">
              <li>
                <Link href="/courses" className="inline-flex items-center min-h-11 lg:min-h-0 text-white hover:text-sky font-medium transition-colors">
                  All courses
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className="inline-flex items-center min-h-11 lg:min-h-0 text-white hover:text-sky font-medium transition-colors">
                  12-month roadmap
                </Link>
              </li>
              <li>
                <Link href="/instructors" className="inline-flex items-center min-h-11 lg:min-h-0 text-white hover:text-sky font-medium transition-colors">
                  Faculty &amp; mentors
                </Link>
              </li>
              <li>
                <Link href="/#blog" className="inline-flex items-center min-h-11 lg:min-h-0 text-white hover:text-sky font-medium transition-colors">
                  Blog &amp; insights
                </Link>
              </li>
            </ul>
          </div>

          {/* Programs */}
          <div>
            <p className="font-heading font-bold text-sm uppercase tracking-wider text-sky mb-4">
              Programs
            </p>
            <ul className="space-y-0 lg:space-y-2.5 text-sm">
              <li>
                <Link href="/courses" className="inline-flex items-center min-h-11 lg:min-h-0 text-white hover:text-sky font-medium transition-colors">
                  AI-Native Full-Stack Engineer
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className="inline-flex items-center min-h-11 lg:min-h-0 text-white hover:text-sky font-medium transition-colors">
                  Curriculum roadmap
                </Link>
              </li>
              <li>
                <Link href="/courses" className="inline-flex items-center min-h-11 lg:min-h-0 text-white hover:text-sky font-medium transition-colors">
                  All courses
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="inline-flex items-center min-h-11 lg:min-h-0 text-white hover:text-sky font-medium transition-colors">
                  Student portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Social / Connect */}
          <div>
            <p className="font-heading font-bold text-sm uppercase tracking-wider text-sky mb-4">
              Connect
            </p>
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
                  className="hit-44 h-10 w-10 flex items-center justify-center rounded-xl border border-sky/25 bg-panel hover:border-sky hover:bg-sky/15 transition-all p-2.5"
                  title={social.name}
                >
                  <img src={social.icon} alt={social.name} className="w-full h-full opacity-90 hover:opacity-100 invert" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t border-sky/15 text-xs text-white/70 gap-4">
          <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/" className="footer-bottom-link inline-flex items-center min-h-11 text-white hover:text-sky font-medium transition-colors">
              Privacy policy
            </Link>
            <Link href="/" className="footer-bottom-link inline-flex items-center min-h-11 text-white hover:text-sky font-medium transition-colors">
              Terms of service
            </Link>

            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ y: 0 }}
              onClick={scrollToTop}
              className="group flex items-center gap-1.5 text-sky hover:text-white font-bold ml-2 cursor-pointer transition-colors"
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
