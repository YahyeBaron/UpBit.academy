/**
 * Catalog ledger (UI plan 5.1): courses grouped by their series, in series order.
 * Everything comes from the course data: no semesters or weeks are invented. A course
 * without a series goes into the last group, sorted by title.
 */
export interface LedgerCourse {
  slug: string;
  title: string;
  seriesName?: string | null;
  seriesOrder?: number | null;
}

export interface LedgerGroup<C extends LedgerCourse> {
  /** The series name, or null for courses outside any series. */
  series: string | null;
  courses: C[];
}

export function ledgerNumeral(course: LedgerCourse): string | null {
  if (!course.seriesName?.trim() || typeof course.seriesOrder !== 'number') return null;
  return String(course.seriesOrder).padStart(2, '0');
}

export function groupCatalog<C extends LedgerCourse>(courses: C[]): LedgerGroup<C>[] {
  const bySeries = new Map<string, C[]>();
  const loose: C[] = [];
  for (const c of courses) {
    const name = c.seriesName?.trim();
    if (name) {
      if (!bySeries.has(name)) bySeries.set(name, []);
      bySeries.get(name)!.push(c);
    } else {
      loose.push(c);
    }
  }
  const order = (a: C, b: C) => {
    const oa = typeof a.seriesOrder === 'number' ? a.seriesOrder : Number.MAX_SAFE_INTEGER;
    const ob = typeof b.seriesOrder === 'number' ? b.seriesOrder : Number.MAX_SAFE_INTEGER;
    return oa !== ob ? oa - ob : a.title.localeCompare(b.title);
  };
  const groups: LedgerGroup<C>[] = [...bySeries.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([series, list]) => ({ series, courses: [...list].sort(order) }));
  if (loose.length) groups.push({ series: null, courses: [...loose].sort((a, b) => a.title.localeCompare(b.title)) });
  return groups;
}
