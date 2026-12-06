import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import {
  BookOpen, Users, DollarSign, PlusCircle, ArrowUpRight,
  CreditCard, Tag, BarChart3, Settings,
  TrendingUp, ShieldCheck, Activity, Globe, Zap,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardOverview() {
  let stats = {
    totalCourses: 0,
    totalUsers: 0,
    totalEnrollments: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    activePromoCodes: 0,
    recentEnrollments: [] as any[],
    topCourses: [] as any[],
  };

  if (process.env.DATABASE_URL) {
    try {
      const [
        courses,
        users,
        enrollmentStats,
        revenueAgg,
        pendingCount,
        activeCodes,
        recentEnrollments,
      ] = await Promise.all([
        prisma.course.count({ where: { isDeleted: false } }),
        prisma.user.count(),
        prisma.enrollment.count(),
        prisma.enrollment.aggregate({
          _sum: { amountPaid: true },
          where: { paymentStatus: 'COMPLETED' },
        }),
        prisma.enrollment.count({ where: { paymentStatus: 'PENDING' } }),
        prisma.promoCode.count({ where: { isActive: true } }),
        prisma.enrollment.findMany({
          where: { paymentStatus: 'COMPLETED' },
          include: {
            user: { select: { name: true, email: true, avatar: true } },
            course: { select: { title: true, slug: true } },
          },
          orderBy: { enrolledAt: 'desc' },
          take: 8,
        }),
      ]);

      stats = {
        totalCourses: courses,
        totalUsers: users,
        totalEnrollments: enrollmentStats,
        totalRevenue: Number(revenueAgg._sum.amountPaid || 0),
        pendingPayments: pendingCount,
        activePromoCodes: activeCodes,
        recentEnrollments: recentEnrollments.map((enr: any) => ({
          ...enr,
          amountPaid: Number(enr.amountPaid || 0),
        })),
        topCourses: [],
      };
    } catch (e) {
      console.error('Admin overview stats error:', e);
    }
  }

  const quickLinks = [
    { href: '/admin/courses/new', icon: PlusCircle, label: 'Create Course', desc: 'Add new course to catalog', accent: 'bg-[#FF4D5A] text-white' },
    { href: '/admin/users', icon: Users, label: 'Manage Users', desc: 'View & update user roles', accent: 'bg-[#A8D8FF] text-[#050914]' },
    { href: '/admin/enrollments', icon: CreditCard, label: 'Enrollments', desc: 'Grant or revoke access', accent: 'bg-[#A8D8FF] text-[#050914]' },
    { href: '/admin/promo-codes', icon: Tag, label: 'Promo Codes', desc: 'Create discount codes', accent: 'bg-[#FF4D5A] text-white' },
    { href: '/admin/analytics', icon: BarChart3, label: 'Analytics', desc: 'Revenue & engagement data', accent: 'bg-[#A8D8FF] text-[#050914]' },
    { href: '/admin/settings', icon: Settings, label: 'Settings', desc: 'Platform configuration', accent: 'bg-white text-[#050914]' },
  ];

  return (
    <div className="space-y-8 font-sans">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#A8D8FF] mb-2 font-space-grotesk">
            <ShieldCheck size={14} />
            <span>BitScholar Academy — Super Admin Control Center</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            Platform Overview
          </h1>
          <p className="text-sm text-white/70 mt-1">
            Full A-to-Z control: courses, users, payments, quizzes, analytics &amp; settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 text-[#A8D8FF] text-xs font-bold">
            <Activity size={12} className="animate-pulse" />
            Platform Live
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FF4D5A]/15 border border-[#FF4D5A]/35 text-[#FF4D5A] text-xs font-bold">
            <Zap size={12} />
            {stats.pendingPayments} Pending
          </div>
        </div>
      </div>

      {/* ── KPI Metric Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] space-y-3 relative overflow-hidden group hover:border-[#A8D8FF]/50 transition-all">
          <div className="flex items-center justify-between relative">
            <span className="text-xs font-bold text-white/70 uppercase tracking-wider">Total Courses</span>
            <div className="p-2 rounded-xl bg-[#A8D8FF]/15 text-[#A8D8FF] border border-[#A8D8FF]/30">
              <BookOpen size={16} />
            </div>
          </div>
          <p className="text-3xl font-black text-white relative">{stats.totalCourses}</p>
          <Link href="/admin/courses" className="text-[11px] text-[#A8D8FF] font-semibold flex items-center gap-1 relative hover:text-white">
            <ArrowUpRight size={12} /> Manage courses
          </Link>
        </div>

        <div className="p-5 rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] space-y-3 relative overflow-hidden group hover:border-[#A8D8FF]/50 transition-all">
          <div className="flex items-center justify-between relative">
            <span className="text-xs font-bold text-white/70 uppercase tracking-wider">Total Users</span>
            <div className="p-2 rounded-xl bg-[#A8D8FF]/15 text-[#A8D8FF] border border-[#A8D8FF]/30">
              <Users size={16} />
            </div>
          </div>
          <p className="text-3xl font-black text-white relative">{stats.totalUsers.toLocaleString()}</p>
          <Link href="/admin/users" className="text-[11px] text-[#A8D8FF] font-semibold flex items-center gap-1 relative hover:text-white">
            <ArrowUpRight size={12} /> Manage users
          </Link>
        </div>

        <div className="p-5 rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] space-y-3 relative overflow-hidden group hover:border-[#A8D8FF]/50 transition-all">
          <div className="flex items-center justify-between relative">
            <span className="text-xs font-bold text-white/70 uppercase tracking-wider">Enrollments</span>
            <div className="p-2 rounded-xl bg-[#A8D8FF]/15 text-[#A8D8FF] border border-[#A8D8FF]/30">
              <CreditCard size={16} />
            </div>
          </div>
          <p className="text-3xl font-black text-white relative">{stats.totalEnrollments.toLocaleString()}</p>
          <Link href="/admin/enrollments" className="text-[11px] text-[#A8D8FF] font-semibold flex items-center gap-1 relative hover:text-white">
            <ArrowUpRight size={12} /> View sales
          </Link>
        </div>

        <div className="p-5 rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] space-y-3 relative overflow-hidden group hover:border-[#A8D8FF]/50 transition-all">
          <div className="flex items-center justify-between relative">
            <span className="text-xs font-bold text-white/70 uppercase tracking-wider">Platform Revenue</span>
            <div className="p-2 rounded-xl bg-[#FF4D5A]/15 text-[#FF4D5A] border border-[#FF4D5A]/30">
              <DollarSign size={16} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#A8D8FF] relative">${stats.totalRevenue.toLocaleString()}</p>
          <Link href="/admin/analytics" className="text-[11px] text-[#FF4D5A] font-semibold flex items-center gap-1 relative hover:text-white">
            <TrendingUp size={12} /> View analytics
          </Link>
        </div>
      </div>

      {/* ── Quick Action Grid ── */}
      <div>
        <h2 className="text-lg font-extrabold text-white mb-4 flex items-center gap-2">
          <Globe size={18} className="text-[#A8D8FF]" /> Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {quickLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="p-5 rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] hover:border-[#A8D8FF]/50 hover:bg-[#101B36] transition-all group relative overflow-hidden"
            >
              <div className={`inline-flex p-2.5 rounded-xl ${item.accent} shadow-lg mb-3`}>
                <item.icon size={18} />
              </div>
              <p className="font-extrabold text-white text-sm">{item.label}</p>
              <p className="text-xs text-white/70 mt-0.5">{item.desc}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Recent Sales Activity ── */}
      {stats.recentEnrollments.length > 0 && (
        <div className="rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <CreditCard size={18} className="text-[#A8D8FF]" /> Recent Sales
            </h2>
            <Link href="/admin/enrollments" className="text-xs font-bold text-[#A8D8FF] hover:text-white">
              View All →
            </Link>
          </div>

          <div className="divide-y divide-[#A8D8FF]/10">
            {stats.recentEnrollments.map((enr: any) => (
              <div key={enr.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={enr.user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${enr.user?.name}`}
                    alt={enr.user?.name}
                    className="w-8 h-8 rounded-full object-cover border border-[#A8D8FF]/25 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{enr.user?.name}</p>
                    <p className="text-xs text-white/65 truncate">{enr.course?.title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-[#A8D8FF]">${Number(enr.amountPaid || 0)}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 text-[#A8D8FF]">
                    PAID
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Platform Status ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-[#A8D8FF]/20 bg-[#0A1124] text-center">
          <p className="text-xs text-white/70 mb-1">Active Promo Codes</p>
          <p className="text-2xl font-black text-[#A8D8FF]">{stats.activePromoCodes}</p>
          <Link href="/admin/promo-codes" className="text-[10px] text-[#A8D8FF] hover:underline">Manage →</Link>
        </div>
        <div className="p-4 rounded-xl border border-[#A8D8FF]/20 bg-[#0A1124] text-center">
          <p className="text-xs text-white/70 mb-1">Pending Payments</p>
          <p className="text-2xl font-black text-[#FF4D5A]">{stats.pendingPayments}</p>
          <Link href="/admin/enrollments?status=PENDING" className="text-[10px] text-[#FF4D5A] hover:underline">Review →</Link>
        </div>
        <div className="p-4 rounded-xl border border-[#A8D8FF]/20 bg-[#0A1124] text-center">
          <p className="text-xs text-white/70 mb-1">Quizzes Hub</p>
          <p className="text-2xl font-black text-[#A8D8FF]">—</p>
          <Link href="/admin/quizzes" className="text-[10px] text-[#A8D8FF] hover:underline">Setup →</Link>
        </div>
        <div className="p-4 rounded-xl border border-[#A8D8FF]/20 bg-[#0A1124] text-center">
          <p className="text-xs text-white/70 mb-1">System Settings</p>
          <p className="text-2xl font-black text-white">●</p>
          <Link href="/admin/settings" className="text-[10px] text-[#A8D8FF] hover:underline">Configure →</Link>
        </div>
      </div>
    </div>
  );
}
