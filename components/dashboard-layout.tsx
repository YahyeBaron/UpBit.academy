'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  Award,
  User as UserIcon,
  Flame,
  Zap,
  LogOut,
  Compass,
  Menu,
  X,
} from 'lucide-react';
import { UserButton, useUser, SignOutButton, ClerkLoaded, ClerkLoading } from '@clerk/nextjs';
import { MOCK_STUDENT } from '@/lib/data';
import Image from 'next/image';

import Logo from '@/components/logo';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isLoaded } = useUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/my-courses', label: 'My Courses', icon: BookOpen },
    { href: '/roadmap', label: 'Learning Path', icon: Compass },
    { href: '/dashboard/achievements', label: 'Achievements', icon: Award },
    { href: '/dashboard/profile', label: 'Profile', icon: UserIcon },
  ];

  const displayName = isLoaded && user ? user.fullName || user.firstName || MOCK_STUDENT.name : MOCK_STUDENT.name;
  const avatarUrl = isLoaded && user ? user.imageUrl : MOCK_STUDENT.avatar;

  return (
    <div className="min-h-screen bg-[#050914] text-white flex flex-col font-sans selection:bg-[#A8D8FF] selection:text-[#050914]">
      {/* ── Dashboard Topbar ── */}
      <header className="h-16 border-b border-[#A8D8FF]/15 bg-[#050914]/90 backdrop-blur-xl px-4 md:px-6 flex items-center justify-between sticky top-0 z-40">
        {/* Left: Mobile drawer toggle + Logo + badge */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-xl border border-[#A8D8FF]/25 bg-[#0A1124] text-white hover:border-[#A8D8FF] transition-colors"
            aria-label="Toggle Dashboard Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <Link href="/" className="flex items-center gap-2">
            <Logo variant="full" surface="dark" imageSize={34} mobileImageSize={28} responsiveCompact />
          </Link>
          <span className="hidden sm:inline px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#A8D8FF]/15 text-[#A8D8FF] border border-[#A8D8FF]/30 uppercase tracking-wider font-space-grotesk">
            Student Portal
          </span>
        </div>

        {/* Right: stats + avatar */}
        <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
          {/* Streak */}
          <div className="flex items-center gap-1 md:gap-1.5 px-2 md:px-3 py-1.5 rounded-xl bg-[#FF4D5A]/15 border border-[#FF4D5A]/35 text-[#FF4D5A] text-xs font-bold font-space-grotesk">
            <Flame size={15} className="shrink-0" />
            <span className="hidden sm:inline">{MOCK_STUDENT.streak} Day Streak!</span>
            <span className="sm:hidden text-[11px]">{MOCK_STUDENT.streak}d</span>
          </div>

          {/* XP */}
          <div className="flex items-center gap-1 md:gap-1.5 px-2 md:px-3 py-1.5 rounded-xl bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 text-[#A8D8FF] text-xs font-bold font-space-grotesk">
            <Zap size={15} className="shrink-0" />
            <span className="hidden sm:inline">{MOCK_STUDENT.totalPoints} XP</span>
            <span className="sm:hidden text-[11px]">{MOCK_STUDENT.totalPoints}</span>
          </div>

          {/* Avatar */}
          <div className="flex items-center gap-2 md:gap-3">
            {isLoaded && user ? (
              <>
                <ClerkLoaded>
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox: {
                          width: '34px',
                          height: '34px',
                          border: '2px solid #A8D8FF',
                          borderRadius: '50%',
                        },
                      },
                    }}
                  />
                </ClerkLoaded>
                <ClerkLoading>
                  <div className="w-8 h-8 rounded-full bg-[#A8D8FF]/15 animate-pulse border border-[#A8D8FF]/40" />
                </ClerkLoading>
              </>
            ) : (
              <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[#A8D8FF]/40">
                <Image src={avatarUrl} alt={displayName} fill className="object-cover" />
              </div>
            )}
            <div className="hidden lg:block text-left">
              <p className="text-xs font-bold text-white font-space-grotesk">{displayName}</p>
              <p className="text-[10px] text-[#A8D8FF]/70">{MOCK_STUDENT.level}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Dropdown Drawer (no bottom bar) */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#A8D8FF]/20 bg-[#0A1124] px-4 py-4 space-y-2 z-30">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold font-space-grotesk transition-all ${
                  isActive
                    ? 'bg-[#FF4D5A] text-white font-bold'
                    : 'text-white/80 hover:text-white hover:bg-[#A8D8FF]/10'
                }`}
              >
                <Icon size={17} className={isActive ? 'text-white' : 'text-[#A8D8FF]'} />
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-[#A8D8FF]/15">
            <SignOutButton>
              <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#FF4D5A] hover:bg-[#FF4D5A]/15 transition-colors">
                <LogOut size={17} />
                Sign Out
              </button>
            </SignOutButton>
          </div>
        </div>
      )}

      {/* ── Body ── */}
      <div className="flex-1 flex overflow-x-hidden">
        {/* Sidebar — md+ only */}
        <aside className="w-64 border-r border-[#A8D8FF]/15 bg-[#0A1124] p-6 flex-col justify-between hidden md:flex shrink-0">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-[#A8D8FF]/70 uppercase tracking-wider mb-4 px-3 font-space-grotesk">
              Navigation
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold font-space-grotesk transition-all ${
                    isActive
                      ? 'bg-[#FF4D5A] text-white shadow-lg shadow-[#FF4D5A]/25 border border-[#FF4D5A]'
                      : 'text-white/80 hover:text-white hover:bg-[#A8D8FF]/10'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-white' : 'text-[#A8D8FF]'} />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="pt-6 border-t border-[#A8D8FF]/15">
            <SignOutButton>
              <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-white/75 hover:text-[#FF4D5A] hover:bg-[#FF4D5A]/10 transition-colors">
                <LogOut size={18} />
                Sign Out
              </button>
            </SignOutButton>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 md:p-10 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
