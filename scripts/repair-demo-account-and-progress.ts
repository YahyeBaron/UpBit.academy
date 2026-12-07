/**
 * Data repair after the 0.2 cleanup (2026-12-07), owner-approved scope:
 *
 *  1. The "Enrolled Student" account (cmsd6fsrj…, no Clerk ID, demo data from 2026-08-03):
 *     its 3 PENDING orders -> status VOID, its 3 PENDING enrollments -> paymentStatus VOID.
 *     The user row is kept. It has no payment events; revenue (COMPLETED enrollments) is unchanged.
 *
 *  2. Restore LessonProgress on ultimate-nextjs-guide lost when the curriculum was
 *     deleted and recreated on 2026-09-08 15:39:26 UTC (audit N-1):
 *       - cms7d91sg… (progress 100, holds the course certificate): all 5 lessons completed
 *       - cmsuhv1gm…, cmshpe79r… (progress 20): lesson 1 completed
 *     completedAt = the enrollment's updatedAt (the last time its progress changed, before the loss).
 *     Enrollment.progress is not written: it already equals completed / lessons (100, 20, 20); checked.
 *
 *   pnpm tsx scripts/repair-demo-account-and-progress.ts           # dry run (read-only transaction)
 *   pnpm tsx scripts/repair-demo-account-and-progress.ts --apply   # writes, in one transaction
 *
 * Every row is pinned. Any difference from the reviewed state refuses --apply; every write must
 * change exactly the expected rows; revenue must not change. Uses DIRECT_URL (or DATABASE_URL).
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { PrismaClient, Prisma } from '@prisma/client';
import { CHECKOUT_ORDER_STATUS } from '../lib/payments/domain.ts';

const APPLY = process.argv.includes('--apply');
const unknownArgs = process.argv.slice(2).filter((a) => a !== '--apply');
if (unknownArgs.length) {
  console.error(`Unknown argument(s): ${unknownArgs.join(' ')}. Only --apply is accepted.`);
  process.exit(2);
}
const envFile = path.join(process.cwd(), '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile); // does not override variables already set
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) {
  console.error('Set DIRECT_URL or DATABASE_URL.');
  process.exit(2);
}

const VOID = CHECKOUT_ORDER_STATUS.VOID;
const DEMO_USER = 'cmsd6fsrj0000uliwnb5ritf6';
const DEMO_ORDERS = ['cmsn6ahy0000julj0sad74094', 'cmsn69y1d0003ulj0pvu4mo8n', 'cmsn6ablb000fulj0kxnk6rmh'];
const DEMO_ENROLLMENTS = ['cmsd6fu5c0002uliw89gl4qfp', 'cmsiydhdf0002js04l8ken4r9', 'cmsm0n04o0002l204b4o42n8l'];

const COURSE = 'ultimate-nextjs-guide';
const LESSONS = ['l1', 'l2', 'l3', 'lesson-1785763521515', 'lesson-1785763522379'];
const RESTORE: { userId: string; lessons: string[]; progress: number }[] = [
  { userId: 'cms7d91sg0000l704r9she10d', lessons: LESSONS, progress: 100 },
  { userId: 'cmsuhv1gm0000la04lx8j319h', lessons: ['l1'], progress: 20 },
  { userId: 'cmshpe79r0007jq04tpd5gn5q', lessons: ['l1'], progress: 20 },
];

type Tx = Prisma.TransactionClient;
const ts = (d: Date | null | undefined) => (d ? d.toISOString().replace('.000Z', 'Z') : '');

async function revenue(tx: Tx) {
  const r = await tx.enrollment.aggregate({ where: { paymentStatus: 'COMPLETED' }, _sum: { amountPaid: true }, _count: true });
  return { total: Number(r._sum.amountPaid ?? 0), count: r._count };
}

async function main() {
  console.log(`Database host: ${new URL(url!).host}`);
  console.log(APPLY ? 'Mode: APPLY (writes, one transaction)' : 'Mode: DRY RUN (read-only transaction; pass --apply to write)');
  const db = new PrismaClient({ datasources: { db: { url } } });
  try {
    await db.$transaction(
      async (tx) => {
        if (!APPLY) await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
        const problems: string[] = [];

        // ── 1. Demo account ────────────────────────────────────────────────
        const user = await tx.user.findUnique({ where: { id: DEMO_USER }, select: { id: true, name: true, clerkId: true } });
        const orders = await tx.checkoutOrder.findMany({ where: { userId: DEMO_USER }, orderBy: { createdAt: 'asc' } });
        const enrollments = await tx.enrollment.findMany({ where: { userId: DEMO_USER }, orderBy: { enrolledAt: 'asc' } });
        const events = await tx.paymentEvent.count({ where: { transactionRef: { in: orders.map((o) => o.id) } } });
        const progressRows = await tx.lessonProgress.count({ where: { userId: DEMO_USER } });
        if (!user || user.clerkId !== null || user.name !== 'Enrolled Student') problems.push(`demo user ${DEMO_USER} not as reviewed`);
        if (orders.map((o) => o.id).sort().join() !== [...DEMO_ORDERS].sort().join()) problems.push(`demo orders: found ${orders.map((o) => o.id).join(', ')}`);
        if (enrollments.map((e) => e.id).sort().join() !== [...DEMO_ENROLLMENTS].sort().join()) problems.push(`demo enrollments: found ${enrollments.map((e) => e.id).join(', ')}`);
        if (events || progressRows) problems.push(`demo user has ${events} payment events and ${progressRows} progress rows (expected 0)`);
        const ordersToVoid = orders.filter((o) => o.status !== VOID);
        const enrollmentsToVoid = enrollments.filter((e) => e.paymentStatus !== VOID);
        for (const o of ordersToVoid) if (o.status !== 'PENDING') problems.push(`order ${o.id} is ${o.status}, reviewed as PENDING`);
        for (const e of enrollmentsToVoid) if (e.paymentStatus !== 'PENDING') problems.push(`enrollment ${e.id} is ${e.paymentStatus}, reviewed as PENDING`);

        console.log('\n== 1. "Enrolled Student" (demo account): orders → VOID');
        console.table(orders.map((o) => ({ id: o.id, course: o.courseId, provider: o.provider, status: o.status, amount: Number(o.finalAmount), created: ts(o.createdAt), action: o.status === VOID ? 'done' : 'VOID' })));
        console.log('   enrollments → paymentStatus VOID');
        console.table(enrollments.map((e) => ({ id: e.id, course: e.courseId, status: e.paymentStatus, amountPaid: Number(e.amountPaid), progress: e.progress, action: e.paymentStatus === VOID ? 'done' : 'VOID' })));

        // ── 2. Progress restore ────────────────────────────────────────────
        const lessons = await tx.lesson.findMany({ where: { section: { courseId: COURSE } }, select: { id: true, title: true } });
        if (lessons.map((l) => l.id).sort().join() !== [...LESSONS].sort().join()) problems.push(`${COURSE} lessons are now ${lessons.map((l) => l.id).join(', ')}`);
        const title = new Map(lessons.map((l) => [l.id, l.title]));
        const toCreate: Prisma.LessonProgressCreateManyInput[] = [];
        const rows: Record<string, string | number | boolean>[] = [];
        for (const r of RESTORE) {
          const enrollment = await tx.enrollment.findUnique({ where: { userId_courseId: { userId: r.userId, courseId: COURSE } } });
          if (!enrollment || enrollment.paymentStatus !== 'COMPLETED' || enrollment.progress !== r.progress) {
            problems.push(`enrollment of ${r.userId}: ${enrollment ? `${enrollment.paymentStatus} ${enrollment.progress}%` : 'missing'}, reviewed as COMPLETED ${r.progress}%`);
            continue;
          }
          const existing = await tx.lessonProgress.findMany({ where: { userId: r.userId, courseId: COURSE }, select: { lessonId: true, completed: true } });
          const unexpected = existing.filter((e) => !r.lessons.includes(e.lessonId) || !e.completed);
          if (unexpected.length) problems.push(`${r.userId} already has other progress rows: ${unexpected.map((e) => e.lessonId).join(', ')}`);
          const after = Math.round((r.lessons.length / LESSONS.length) * 100);
          if (after !== r.progress) problems.push(`${r.userId}: restored rows give ${after}%, enrollment says ${r.progress}%`);
          for (const lessonId of r.lessons) {
            const done = existing.some((e) => e.lessonId === lessonId);
            rows.push({ user: r.userId, lesson: lessonId, title: title.get(lessonId) ?? '?', completedAt: ts(enrollment.updatedAt), action: done ? 'done' : 'create' });
            if (!done) {
              toCreate.push({
                userId: r.userId,
                lessonId,
                courseId: COURSE,
                completed: true,
                watchedPct: 100,
                completedAt: enrollment.updatedAt,
              });
            }
          }
        }
        console.log(`\n== 2. Restore LessonProgress on ${COURSE} (completed, watchedPct 100)`);
        console.table(rows);

        const before = await revenue(tx);
        const remaining = ordersToVoid.length + enrollmentsToVoid.length + toCreate.length;
        console.log('\n== Final counts');
        console.table({
          'CheckoutOrder → VOID': ordersToVoid.length,
          'Enrollment → VOID': enrollmentsToVoid.length,
          'LessonProgress created': toCreate.length,
          'Enrollment.progress changed': 0,
        });
        console.log(`   Revenue: $${before.total} over ${before.count} COMPLETED enrollments (unchanged: the demo rows are PENDING)`);

        if (problems.length) {
          console.log('\n⚠ Differs from the reviewed state:');
          for (const p of problems) console.log(`   - ${p}`);
          if (APPLY) throw new Error('Refusing to apply.');
        } else {
          console.log('\n✔ Matches the reviewed state.');
        }
        console.log(`Remaining to change: ${remaining}`);
        if (remaining === 0) {
          console.log('✔ Nothing left to change.');
          return;
        }
        if (!APPLY) return;

        const expect = (label: string, got: number, want: number) => {
          if (got !== want) throw new Error(`${label}: changed ${got} row(s), expected ${want}. Rolled back.`);
        };
        expect(
          'orders',
          (await tx.checkoutOrder.updateMany({ where: { id: { in: ordersToVoid.map((o) => o.id) }, userId: DEMO_USER, status: 'PENDING' }, data: { status: VOID } })).count,
          ordersToVoid.length
        );
        expect(
          'enrollments',
          (await tx.enrollment.updateMany({ where: { id: { in: enrollmentsToVoid.map((e) => e.id) }, userId: DEMO_USER, paymentStatus: 'PENDING' }, data: { paymentStatus: VOID } })).count,
          enrollmentsToVoid.length
        );
        expect('lesson progress', (await tx.lessonProgress.createMany({ data: toCreate })).count, toCreate.length);
        const after = await revenue(tx);
        if (after.total !== before.total || after.count !== before.count) throw new Error(`Revenue changed ($${before.total} → $${after.total}). Rolled back.`);
        console.log(`\n✔ Applied. Revenue unchanged ($${after.total}).`);
      },
      { maxWait: 20000, timeout: 120000 }
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(`\n❌ ${(e as Error).message}`);
  process.exit(1);
});
