import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminOnly, handleApiError } from '@/lib/auth-policy';

export async function GET(req: NextRequest) {
  try {
    await requireAdminOnly();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    // Plan 6.2: roles are an enum (STUDENT, INSTRUCTOR, ADMIN, DELETED); unknown filters are ignored.
    const roleParam = (searchParams.get('role') || '').toUpperCase();
    const role = (['STUDENT', 'INSTRUCTOR', 'ADMIN', 'DELETED'] as const).find((r) => r === roleParam);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
    const skip = (page - 1) * limit;

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ users: [], total: 0 });
    }

    const where: any = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      // Plan 7 (N-16): deleted (anonymized) accounts are listed only when asked for.
      ...(role ? { role } : { role: { not: 'DELETED' as const } }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          instructorId: true,
          avatar: true,
          joinedDate: true,
          createdAt: true,
          _count: {
            select: { enrollments: true, notes: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({ users, total, page, limit });
  } catch (error: any) {
    return handleApiError(error);
  }
}
