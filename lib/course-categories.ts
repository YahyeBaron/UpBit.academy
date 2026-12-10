// Display names for course categories, shared by the catalog filters and the course breadcrumb.
import type { Course } from '@/lib/data';

export const COURSE_CATEGORIES: { id: Course['category']; label: string }[] = [
  { id: 'frontend', label: 'Frontend & Next.js' },
  { id: '3d', label: '3D & animations' },
  { id: 'saas', label: 'SaaS & backend' },
  { id: 'career', label: 'Career & AI' },
];

export function categoryLabel(id: string): string {
  return COURSE_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
