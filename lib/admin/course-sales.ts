/**
 * Admin overview sales table (UI plan 5.5): enrollment counts and revenue per course, plus
 * a totals row. Input is the enrollment groupBy by course and payment status.
 * "paid" counts COMPLETED enrollments (free enrollments complete at $0); revenue sums them.
 * Courses with no enrollments are left out; enrollments of deleted courses are kept under the slug.
 */
export interface SalesGroup {
  courseId: string;
  paymentStatus: string;
  count: number;
  amount: number;
}

export interface CourseSalesRow {
  slug: string;
  title: string;
  paid: number;
  pending: number;
  revenue: number;
}

export function summarizeCourseSales(
  courses: Array<{ slug: string; title: string }>,
  groups: SalesGroup[],
): { rows: CourseSalesRow[]; totals: { paid: number; pending: number; revenue: number } } {
  const titles = new Map(courses.map((c) => [c.slug, c.title]));
  const bySlug = new Map<string, CourseSalesRow>();
  for (const g of groups) {
    let row = bySlug.get(g.courseId);
    if (!row) {
      row = { slug: g.courseId, title: titles.get(g.courseId) ?? g.courseId, paid: 0, pending: 0, revenue: 0 };
      bySlug.set(g.courseId, row);
    }
    if (g.paymentStatus === 'COMPLETED') {
      row.paid += g.count;
      row.revenue += g.amount;
    } else if (g.paymentStatus === 'PENDING') {
      row.pending += g.count;
    }
  }
  const rows = [...bySlug.values()]
    .filter((r) => r.paid > 0 || r.pending > 0)
    .map((r) => ({ ...r, revenue: Math.round(r.revenue * 100) / 100 }))
    .sort((a, b) => b.revenue - a.revenue || b.paid - a.paid || a.title.localeCompare(b.title));
  const totals = rows.reduce(
    (t, r) => ({ paid: t.paid + r.paid, pending: t.pending + r.pending, revenue: Math.round((t.revenue + r.revenue) * 100) / 100 }),
    { paid: 0, pending: 0, revenue: 0 },
  );
  return { rows, totals };
}
