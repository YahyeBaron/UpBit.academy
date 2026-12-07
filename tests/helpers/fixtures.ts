import { randomUUID } from 'node:crypto';
import { prisma } from '../../lib/prisma.ts';

/**
 * Creates a throwaway user for a test suite. Every row the payment engine
 * creates for this user (orders, enrollments, promo usages, ...) is removed by
 * `deleteTestUser` through the User → * cascades.
 */
export async function createTestUser(label: string) {
  const suffix = randomUUID().slice(0, 8);
  return prisma.user.create({
    data: {
      clerkId: `test_${label}_${suffix}`,
      email: `test+${label}-${suffix}@example.test`,
      name: `Test ${label}`,
      avatar: '/assets/w-rc.jpg',
      role: 'student',
      joinedDate: 'Test',
    },
  });
}

export async function deleteTestUser(userId: string | undefined) {
  if (!userId) return;
  await prisma.user.deleteMany({ where: { id: userId } });
}

/**
 * Per-suite user pool: `next()` creates a fresh user for each test so tests
 * cannot interfere through shared enrollments; `cleanup()` deletes them all.
 */
export function testUserPool(label: string) {
  const ids: string[] = [];
  return {
    async next(): Promise<string> {
      const user = await createTestUser(label);
      ids.push(user.id);
      return user.id;
    },
    async cleanup(): Promise<void> {
      if (ids.length) await prisma.user.deleteMany({ where: { id: { in: ids } } });
    },
  };
}
