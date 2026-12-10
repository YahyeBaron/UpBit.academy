/**
 * Resolves the current request's viewer for lib/courses/access.ts.
 * Kept apart from access.ts so that module stays free of Clerk and cookies (testable).
 */
import { auth } from '@clerk/nextjs/server';
import { getAdminSession } from '@/lib/admin-auth';
import { getCurrentDbUserAsync } from '@/lib/db-data';
import { ANONYMOUS_VIEWER, type CourseViewer } from './access';

export async function getCourseViewer(): Promise<CourseViewer> {
  const admin = await getAdminSession();
  if (admin && admin.isActive) return { isStaff: true, userId: null };

  const { userId: clerkId } = await auth();
  if (!clerkId) return ANONYMOUS_VIEWER;

  const dbUser = await getCurrentDbUserAsync();
  if (!dbUser) return ANONYMOUS_VIEWER;
  return { isStaff: dbUser.role === 'ADMIN' || dbUser.role === 'INSTRUCTOR', userId: dbUser.id };
}
