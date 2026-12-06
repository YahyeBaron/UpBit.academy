import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/admin-auth';
import AdminLogoutBtn from '@/components/admin/admin-logout-btn';
import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  ShieldCheck,
  Users,
  CreditCard,
  Tag,
  HelpCircle,
  BarChart3,
  Settings,
  GraduationCap,
} from 'lucide-react';

import Logo from '@/components/logo';
import DbKeepAlive from '@/components/admin/db-keep-alive';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let activeAdminName = 'Admin';
  let isAuthenticatedAdmin = false;

  const admin = await getAdminSession();
  if (admin && admin.isActive) {
    isAuthenticatedAdmin = true;
    activeAdminName = admin.username || admin.email || 'Admin';
  }

  if (!isAuthenticatedAdmin) {
    redirect('/admin/login');
  }

  return (
    <div className="min-h-screen bg-[#050914] text-white flex flex-col font-sans selection:bg-[#A8D8FF] selection:text-[#050914]">
      <DbKeepAlive />

      {/* ── Admin Top Navigation Bar ── */}
      <header className="h-16 border-b border-[#A8D8FF]/15 bg-[#050914]/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <Logo variant="full" surface="dark" imageSize={34} mobileImageSize={28} responsiveCompact />
          </Link>
          <div className="hidden sm:block h-4 w-px bg-[#A8D8FF]/20" />
          <div className="hidden sm:flex items-center gap-2">
            <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 text-[#A8D8FF] px-2.5 py-1 rounded-full font-space-grotesk">
              <ShieldCheck size={11} /> Admin Control Panel
            </span>
          </div>
        </div>

        {/* Quick Actions & Dedicated Admin Logout */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/admin/courses/new"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-bold text-xs shadow-lg shadow-[#FF4D5A]/20 transition-all"
          >
            <PlusCircle size={14} /> <span className="hidden sm:inline">Create Course</span>
          </Link>
          <div className="h-4 w-px bg-[#A8D8FF]/20" />
          <AdminLogoutBtn adminName={activeAdminName} />
        </div>
      </header>

      {/* ── Sub Navigation Bar ── */}
      <div className="border-b border-[#A8D8FF]/15 bg-[#0A1124] px-4 sm:px-8 flex items-center gap-1 overflow-x-auto text-xs font-bold text-white/70">
        <Link
          href="/admin"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <LayoutDashboard size={14} className="text-[#A8D8FF]" /> Overview
        </Link>
        <Link
          href="/admin/courses"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <BookOpen size={14} className="text-[#A8D8FF]" /> Courses &amp; Studio
        </Link>
        <Link
          href="/admin/instructors"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <GraduationCap size={14} className="text-[#A8D8FF]" /> Faculty &amp; Instructors
        </Link>
        <Link
          href="/admin/users"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <Users size={14} className="text-[#A8D8FF]" /> User Management
        </Link>
        <Link
          href="/admin/enrollments"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <CreditCard size={14} className="text-[#A8D8FF]" /> Sales &amp; Enrollments
        </Link>
        <Link
          href="/admin/promo-codes"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <Tag size={14} className="text-[#A8D8FF]" /> Promo Codes
        </Link>
        <Link
          href="/admin/quizzes"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <HelpCircle size={14} className="text-[#A8D8FF]" /> Quizzes Hub
        </Link>
        <Link
          href="/admin/analytics"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <BarChart3 size={14} className="text-[#A8D8FF]" /> Analytics
        </Link>
        <Link
          href="/admin/settings"
          className="flex items-center gap-1.5 py-3 px-3 border-b-2 border-transparent hover:text-white hover:border-[#A8D8FF] transition-all whitespace-nowrap"
        >
          <Settings size={14} className="text-[#A8D8FF]" /> Settings
        </Link>
      </div>

      {/* ── Main Content Area ── */}
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
    </div>
  );
}
