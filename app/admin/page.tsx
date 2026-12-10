import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { ArrowRight } from 'lucide-react';
import { Label, Tag } from '@/components/ui';
import { summarizeCourseSales, type CourseSalesRow } from '@/lib/admin/course-sales';

export const dynamic = 'force-dynamic';

/**
 * Admin overview (UI plan 5.5): a per-course sales table with a totals row instead of
 * stat tiles, then recent sales. Every number is a database count or sum.
 */
export default async function AdminDashboardOverview() {
  let counts = { courses: 0, users: 0, activePromoCodes: 0 };
  let rows: CourseSalesRow[] = [];
  let totals = { paid: 0, pending: 0, revenue: 0 };
  let recent: Array<{ id: string; name: string; course: string; amount: number; enrolledAt: Date }> = [];
  let failed = false;

  if (process.env.DATABASE_URL) {
    try {
      const [courses, users, activePromoCodes, grouped, recentEnrollments] = await Promise.all([
        prisma.course.findMany({ where: { isDeleted: false }, select: { slug: true, title: true } }),
        prisma.user.count(),
        prisma.promoCode.count({ where: { isActive: true } }),
        prisma.enrollment.groupBy({
          by: ['courseId', 'paymentStatus'],
          _count: { _all: true },
          _sum: { amountPaid: true },
        }),
        prisma.enrollment.findMany({
          where: { paymentStatus: 'COMPLETED' },
          include: {
            user: { select: { name: true } },
            course: { select: { title: true } },
          },
          orderBy: { enrolledAt: 'desc' },
          take: 8,
        }),
      ]);

      counts = { courses: courses.length, users, activePromoCodes };
      const summary = summarizeCourseSales(
        courses,
        grouped.map((g) => ({
          courseId: g.courseId,
          paymentStatus: g.paymentStatus,
          count: g._count._all,
          amount: Number(g._sum.amountPaid || 0),
        })),
      );
      rows = summary.rows;
      totals = summary.totals;
      recent = recentEnrollments.map((e) => ({
        id: e.id,
        name: e.user?.name || 'Unnamed student',
        course: e.course?.title || e.courseId,
        amount: Number(e.amountPaid || 0),
        enrolledAt: e.enrolledAt,
      }));
    } catch (e) {
      console.error('Admin overview stats error:', e);
      failed = true;
    }
  }

  const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  const links = [
    { href: '/admin/courses/new', label: 'Create a course' },
    { href: '/admin/enrollments', label: 'Enrollments' },
    { href: '/admin/users', label: 'Users' },
    { href: '/admin/promo-codes', label: 'Promo codes' },
    { href: '/admin/analytics', label: 'Analytics' },
    { href: '/admin/settings', label: 'Settings' },
  ];

  return (
    <div className="space-y-10 font-sans">
      <header className="space-y-3">
        <Label>Admin</Label>
        <h1 className="font-heading text-h2 font-bold text-white">Overview</h1>
        <p className="text-small text-white/70 tabular-nums">
          <Link href="/admin/courses" className="hover:text-white underline decoration-white/30">{counts.courses} courses</Link>
          {' · '}
          <Link href="/admin/users" className="hover:text-white underline decoration-white/30">{counts.users.toLocaleString()} users</Link>
          {' · '}
          <Link href="/admin/promo-codes" className="hover:text-white underline decoration-white/30">{counts.activePromoCodes} active promo codes</Link>
          {' · '}
          <Link href="/admin/enrollments?status=PENDING" className="hover:text-white underline decoration-white/30">{totals.pending} pending payments</Link>
        </p>
      </header>

      {failed && (
        <p role="alert" className="text-small text-brand-coral">The figures didn&apos;t load. Check the server logs and reload.</p>
      )}

      <section className="space-y-4">
        <h2 className="font-heading text-h3 font-bold text-white">Sales by course</h2>
        <div className="overflow-x-auto rounded-container border border-white/10">
          <table className="w-full text-small">
            <thead className="bg-panel text-left text-white/60">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Course</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Paid or free</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Pending</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-white/60">No enrollments yet.</td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.slug} className="hover:bg-white/5">
                    <th scope="row" className="px-4 py-3 text-left font-medium text-white">
                      <Link href={`/admin/courses/${r.slug}`} className="hover:underline">{r.title}</Link>
                    </th>
                    <td className="px-4 py-3 text-right tabular-nums text-white/85">{r.paid}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/85">{r.pending}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/85">{money(r.revenue)}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="border-t-2 border-white/20 bg-panel font-bold text-white">
              <tr>
                <th scope="row" className="px-4 py-3 text-left">Total</th>
                <td className="px-4 py-3 text-right tabular-nums">{totals.paid}</td>
                <td className="px-4 py-3 text-right tabular-nums">{totals.pending}</td>
                <td className="px-4 py-3 text-right tabular-nums">{money(totals.revenue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-heading text-h3 font-bold text-white">Recent sales</h2>
          <Link href="/admin/enrollments" className="hit-44 inline-flex items-center gap-1 text-small font-semibold text-white/80 hover:text-white">
            All enrollments <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-small text-white/60">No completed enrollments yet.</p>
        ) : (
          <ul className="border-t border-white/10">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3 border-b border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-label font-bold text-white">
                    {initials(r.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-small font-semibold text-white truncate">{r.name}</p>
                    <p className="text-small text-white/60 truncate">{r.course}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-small font-semibold text-white tabular-nums">{r.amount > 0 ? money(r.amount) : 'Free'}</span>
                  <Tag tone="sky">Paid</Tag>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav aria-label="Admin sections" className="space-y-3">
        <h2 className="font-heading text-h3 font-bold text-white">Go to</h2>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-small">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="hit-44 font-semibold text-white/80 hover:text-white underline decoration-white/30 underline-offset-4">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
