import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { getCurrentDbUserAsync } from '@/lib/db-data';
import { prisma } from '@/lib/prisma';
import { ProfileUpdateSchema } from '@/lib/profile';
import { logger } from '@/lib/logger';

/** Plan 7 (M-8): validated profile update (lib/profile.ts); returns only profile fields. */
export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await getCurrentDbUserAsync();
    if (!dbUser) {
      return NextResponse.json({ error: 'User record not found' }, { status: 404 });
    }

    const parsed = ProfileUpdateSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid profile update' }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: dbUser.id },
      data: parsed.data,
      select: { id: true, name: true, avatar: true },
    });

    return NextResponse.json({ message: 'Profile updated successfully', user }, { status: 200 });
  } catch (error) {
    logger.error('Error updating user profile', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
