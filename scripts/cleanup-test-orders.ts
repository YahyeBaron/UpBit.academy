/**
 * Plan step 0.2 (audit N-2): clean up test-suite data in the application database.
 *
 *   pnpm tsx scripts/cleanup-test-orders.ts           # dry run (default): read-only transaction, prints the plan
 *   pnpm tsx scripts/cleanup-test-orders.ts --apply   # writes, in one transaction
 *
 * Uses DIRECT_URL (falls back to DATABASE_URL) from the environment or .env.
 *
 * Every candidate is pinned below, by ID or (for the mock student's history) by count and a
 * SHA-256 fingerprint of the sorted `id:status` list. The script re-discovers candidates with
 * the selection rules; if anything differs from what was reviewed, it refuses to apply.
 * --apply is also refused while any owner decision in DECISIONS is still null.
 *
 * What it does with each kind of row (marks instead of deleting where the schema allows):
 *   CheckoutOrder    status -> 'VOID' (CHECKOUT_ORDER_STATUS.VOID; terminal, no transition leaves it)
 *   PaymentEvent     status -> 'VOID', metadata.cleanup = { step, reason, previousStatus, at }
 *                    (row kept: it also de-duplicates repeated webhooks)
 *   Enrollment       paymentStatus -> 'VOID' (mock student only; amountPaid and orderId kept as a record)
 *   CourseWaitlist   deleted (the model has no status column)
 *   Course           soft-deleted: isDeleted, isPublished=false, deletedAt, deletedBy (a hard delete
 *                    would cascade to CheckoutOrder)
 *   User (fixtures)  deleted; checked to have no orders, enrollments, promo usages or other rows
 *
 * Revenue (admin dashboard and analytics) is the sum of Enrollment.amountPaid where
 * paymentStatus = 'COMPLETED'. Voiding the mock student's enrollment removes its unpaid $29;
 * the script checks the change is exactly that and rolls back otherwise.
 */
import { createHash } from 'node:crypto';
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
const host = new URL(url).host;

const VOID = CHECKOUT_ORDER_STATUS.VOID;
const STEP = 'plan-0.2';
const REASON = 'test-suite data (audit N-2)';

/** Owner decisions. null = not decided yet; --apply refuses until every one is true or false. */
const DECISIONS: { deleteWaitlistEntry: boolean | null; voidOrderMXCVR46C278: boolean | null } = {
  deleteWaitlistEntry: true, // the 06:17 UTC waitlist entry on full-stack-short-course (owner, 2026-12-07: delete)
  voidOrderMXCVR46C278: true, // failed Sifalo attempt on sifalo-fail-cleanup-course, no money taken (owner, 2026-12-07: void)
};

/** Rows that would still change: 0 once the cleanup has been applied. Queries pinned IDs directly. */
async function remaining(tx: Tx) {
  const mockOrderIds = (await tx.checkoutOrder.findMany({ where: { userId: MOCK_STUDENT_ID }, select: { id: true } })).map((o) => o.id);
  const counts = {
    orders: await tx.checkoutOrder.count({
      where: { status: { not: VOID }, OR: [{ id: { in: Object.keys(PINNED.orders) } }, { userId: MOCK_STUDENT_ID }] },
    }),
    paymentEvents: await tx.paymentEvent.count({
      where: { status: { not: VOID }, OR: [{ id: { in: Object.keys(PINNED.paymentEvents) } }, { transactionRef: { in: mockOrderIds } }] },
    }),
    enrollment: await tx.enrollment.count({ where: { id: PINNED.mockEnrollment.id, paymentStatus: { not: VOID } } }),
    waitlist: await tx.courseWaitlist.count({ where: { id: { in: PINNED.waitlist } } }),
    courses: await tx.course.count({ where: { slug: { in: PINNED.courses }, isDeleted: false } }),
    users: await tx.user.count({ where: { id: { in: PINNED.users } } }),
  };
  return { counts, total: Object.values(counts).reduce((a, b) => a + b, 0) };
}

// Test run on 2026-12-07 (UTC), inclusive of the whole 07:16 minute.
const WINDOW_START = new Date('2026-12-07T06:17:00Z');
const WINDOW_END = new Date('2026-12-07T07:17:00Z');

const AUDIT_ORDER_IDS = ['ORDER-MXCXSUB3-131', 'ORDER-MXCXSZA9-802', 'ORDER-MXCXT46M-395', 'ORDER-MXCXT99T-938'];
const MOCK_STUDENT_ID = 'cms4iykpb000fuls010hdndt0'; // seed user "Ahmed Hassan" (MOCK_STUDENT); tests picked it via findFirst()
const TEST_USER_CLERK_PREFIX = 'test_sifalo_';
const TEST_COURSE_SUFFIX = '-cleanup-course';
const TEST_COURSE_EXTRA = ['sifalo-audit-test-course'];
const MANUAL_ORDER_ID = 'ORDER-MXCVR46C-278';
const MANUAL_ORDER_EVENT_ID = 'cmxcvs8fa0004js07fjyb4ulh';
const WAITLIST_ENTRY_ID = '6681cc22-3a42-4606-b14a-14e4d1f05b48';

/** Reviewed 2026-12-07 (dry runs). Prior statuses are enforced on apply. */
const PINNED = {
  orders: {
    'ORDER-MXCXSUB3-131': 'PENDING',
    'ORDER-MXCXSZA9-802': 'COMPLETED',
    'ORDER-MXCXT46M-395': 'COMPLETED',
    'ORDER-MXCXT99T-938': 'REVERSED',
    [MANUAL_ORDER_ID]: 'FAILED',
  } as Record<string, string>,
  paymentEvents: {
    [MANUAL_ORDER_EVENT_ID]: 'FAILED',
    cmxcxt2320002ulpga8va26o1: 'COMPLETED',
    cmxcxt76e0005ulpgb4q0ikwc: 'COMPLETED',
    cmxcxtc3t0006ulpguivqxeid: 'REVERSED',
  } as Record<string, string>,
  // The mock student's orders before 2026-12-07 (8 earlier test runs) and their payment events.
  mockHistoryOrders: { count: 110, sha256: '0fa164aaa113ee3ea4bc9037ae490b129b0ac06ff0fdd22c3f49f886bfb1b064' },
  mockHistoryEvents: { count: 64, sha256: '62bd2d52e78a4bf01bc9991ab8bbc4bf1423ef5be85bbe1efdc325c45523a971' },
  mockEnrollment: { id: 'cmsvjskyp0001uly4jiu5scsf', paymentStatus: 'COMPLETED', amountPaid: 29 },
  waitlist: [WAITLIST_ENTRY_ID],
  users: ['cmuibo13c0000ulygc9jehpnf', 'cmuibon5n0003ulyggv1enzpe'],
  courses: ['sifalo-audit-test-course', 'sifalo-fail-cleanup-course'],
};

type Tx = Prisma.TransactionClient;
const money = (v: Prisma.Decimal | number | null | undefined) => Number(v ?? 0);
const ts = (d: Date | null | undefined) => (d ? d.toISOString().replace('.000Z', 'Z') : '');
const fingerprint = (rows: { id: string; status: string }[]) =>
  createHash('sha256')
    .update(rows.map((r) => `${r.id}:${r.status}`).sort().join('\n'))
    .digest('hex');
const tally = (rows: { status: string }[]) =>
  Object.entries(rows.reduce<Record<string, number>>((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {}))
    .map(([k, n]) => `${k} ${n}`)
    .join(', ');

async function discover(tx: Tx) {
  const testUsers = await tx.user.findMany({
    where: { clerkId: { startsWith: TEST_USER_CLERK_PREFIX } },
    select: {
      id: true,
      clerkId: true,
      createdAt: true,
      _count: {
        select: {
          orders: true,
          enrollments: true,
          promoUsages: true,
          lessonProgress: true,
          notes: true,
          achievements: true,
          uploadedFiles: true,
          certificates: true,
          discussionThreads: true,
          discussionReplies: true,
          quizAttempts: true,
        },
      },
    },
  });
  const testUserIds = testUsers.map((u) => u.id);

  const courses = await tx.course.findMany({
    where: { OR: [{ slug: { endsWith: TEST_COURSE_SUFFIX } }, { slug: { in: TEST_COURSE_EXTRA } }] },
    select: { slug: true, title: true, isPublished: true, isDeleted: true, _count: { select: { enrollments: true, orders: true } } },
  });
  const courseSlugs = courses.map((c) => c.slug);

  // Today's candidates (audit orders, the test-run window, test courses, test users).
  const orders = await tx.checkoutOrder.findMany({
    where: {
      OR: [
        { id: { in: AUDIT_ORDER_IDS } },
        { createdAt: { gte: WINDOW_START, lt: WINDOW_END } },
        { courseId: { in: courseSlugs } },
        { userId: { in: testUserIds } },
      ],
    },
    orderBy: { createdAt: 'asc' },
  });
  const orderIds = orders.map((o) => o.id);
  const paymentEvents = await tx.paymentEvent.findMany({
    where: { OR: [{ createdAt: { gte: WINDOW_START, lt: WINDOW_END } }, { transactionRef: { in: orderIds } }] },
    orderBy: { createdAt: 'asc' },
  });

  // The mock student's earlier test-run orders and their payment events.
  const mockHistoryOrders = await tx.checkoutOrder.findMany({
    where: { userId: MOCK_STUDENT_ID, id: { notIn: orderIds } },
    select: { id: true, status: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
  const mockHistoryEvents = await tx.paymentEvent.findMany({
    where: { transactionRef: { in: mockHistoryOrders.map((o) => o.id) } },
    select: { id: true, status: true, metadata: true },
  });
  const mockEnrollments = await tx.enrollment.findMany({ where: { userId: MOCK_STUDENT_ID } });

  const waitlist = await tx.courseWaitlist.findMany({
    where: { OR: [{ createdAt: { gte: WINDOW_START, lt: WINDOW_END } }, { courseId: { in: courseSlugs } }] },
  });
  // Enrollments/promo usages tied to test users, test courses or candidate orders (other than the mock student's).
  const otherEnrollments = await tx.enrollment.findMany({
    where: {
      userId: { not: MOCK_STUDENT_ID },
      OR: [{ userId: { in: testUserIds } }, { courseId: { in: courseSlugs } }, { orderId: { in: orderIds } }],
    },
  });
  const promoUsages = await tx.promoCodeUsage.findMany({
    where: {
      OR: [
        { userId: { in: [...testUserIds, MOCK_STUDENT_ID] } },
        { courseId: { in: courseSlugs } },
        { orderId: { in: [...orderIds, ...mockHistoryOrders.map((o) => o.id)] } },
      ],
    },
  });

  return { testUsers, courses, orders, paymentEvents, mockHistoryOrders, mockHistoryEvents, mockEnrollments, waitlist, otherEnrollments, promoUsages };
}

type Found = Awaited<ReturnType<typeof discover>>;

function compareToPinned(f: Found): string[] {
  const problems: string[] = [];
  const same = (label: string, found: string[], pinned: string[]) => {
    const a = [...found].sort().join(',');
    const b = [...pinned].sort().join(',');
    if (a !== b) problems.push(`${label}: found [${a}] but reviewed [${b}]`);
  };
  same('orders', f.orders.map((o) => o.id), Object.keys(PINNED.orders));
  same('paymentEvents', f.paymentEvents.map((p) => p.id), Object.keys(PINNED.paymentEvents));
  same('waitlist', f.waitlist.map((w) => w.id), PINNED.waitlist);
  same('users', f.testUsers.map((u) => u.id), PINNED.users);
  same('courses', f.courses.map((c) => c.slug), PINNED.courses);
  same('other enrollments', f.otherEnrollments.map((e) => e.id), []);
  same('promo usages', f.promoUsages.map((p) => p.id), []);
  same('mock student enrollments', f.mockEnrollments.map((e) => e.id), [PINNED.mockEnrollment.id]);
  for (const o of f.orders) {
    if (PINNED.orders[o.id] && o.status !== PINNED.orders[o.id]) problems.push(`order ${o.id}: status ${o.status}, reviewed as ${PINNED.orders[o.id]}`);
  }
  for (const p of f.paymentEvents) {
    if (PINNED.paymentEvents[p.id] && p.status !== PINNED.paymentEvents[p.id]) {
      problems.push(`paymentEvent ${p.id}: status ${p.status}, reviewed as ${PINNED.paymentEvents[p.id]}`);
    }
  }
  const pinSet = (label: string, rows: { id: string; status: string }[], pin: { count: number; sha256: string }) => {
    const sha = fingerprint(rows);
    if (rows.length !== pin.count || sha !== pin.sha256) {
      problems.push(`${label}: ${rows.length} rows, fingerprint ${sha}; reviewed ${pin.count} rows, ${pin.sha256}`);
    }
  };
  pinSet('mock student history orders', f.mockHistoryOrders, PINNED.mockHistoryOrders);
  pinSet('mock student history payment events', f.mockHistoryEvents, PINNED.mockHistoryEvents);
  const e = f.mockEnrollments.find((x) => x.id === PINNED.mockEnrollment.id);
  if (e && (e.paymentStatus !== PINNED.mockEnrollment.paymentStatus || money(e.amountPaid) !== PINNED.mockEnrollment.amountPaid)) {
    problems.push(`mock enrollment: ${e.paymentStatus} $${money(e.amountPaid)}, reviewed as ${PINNED.mockEnrollment.paymentStatus} $${PINNED.mockEnrollment.amountPaid}`);
  }
  for (const u of f.testUsers) {
    const related = Object.entries(u._count).filter(([, n]) => n > 0);
    if (related.length) problems.push(`user ${u.clerkId} has related rows (${related.map(([k, n]) => `${k}=${n}`).join(', ')}); deleting would cascade`);
  }
  return problems;
}

async function revenue(tx: Tx) {
  const total = await tx.enrollment.aggregate({ where: { paymentStatus: 'COMPLETED' }, _sum: { amountPaid: true }, _count: true });
  const byProvider = await tx.enrollment.groupBy({
    by: ['provider'],
    where: { paymentStatus: 'COMPLETED' },
    _sum: { amountPaid: true },
    _count: { _all: true },
  });
  return {
    total: money(total._sum.amountPaid),
    count: total._count,
    byProvider: byProvider.map((p) => ({ provider: p.provider ?? '(none)', enrollments: p._count._all, revenue: money(p._sum.amountPaid) })),
  };
}

/** The rows the script will change, given DECISIONS (an undecided item is left out). */
function plan(f: Found) {
  const keepManual = DECISIONS.voidOrderMXCVR46C278 !== true;
  const orders = f.orders.filter((o) => !(keepManual && o.id === MANUAL_ORDER_ID));
  const events = f.paymentEvents.filter((p) => !(keepManual && p.id === MANUAL_ORDER_EVENT_ID));
  const waitlist = DECISIONS.deleteWaitlistEntry === true ? f.waitlist : [];
  return { orders, events, waitlist };
}

function report(f: Found, before: Awaited<ReturnType<typeof revenue>>) {
  const p = plan(f);
  const decided = (v: boolean | null, yes: string, no: string) => (v === null ? 'UNDECIDED (left out)' : v ? yes : no);

  console.log('\n== Today: CheckoutOrder → VOID');
  console.table(f.orders.map((o) => ({ id: o.id, user: o.userId, course: o.courseId, provider: o.provider, status: o.status, amount: money(o.finalAmount), created: ts(o.createdAt), action: p.orders.includes(o) ? 'VOID' : 'keep' })));
  console.log('== Today: PaymentEvent → VOID');
  console.table(f.paymentEvents.map((e) => ({ id: e.id, provider: e.provider, ref: e.transactionRef, status: e.status, amount: money(e.amount), created: ts(e.createdAt), action: p.events.includes(e) ? 'VOID' : 'keep' })));
  console.log('== Mock student (seed user "Ahmed Hassan")');
  console.log(`   earlier orders → VOID: ${f.mockHistoryOrders.length} (${tally(f.mockHistoryOrders)}), ${ts(f.mockHistoryOrders[0]?.createdAt)} → ${ts(f.mockHistoryOrders.at(-1)?.createdAt)}`);
  console.log(`     fingerprint ${fingerprint(f.mockHistoryOrders)}`);
  console.log(`   their payment events → VOID: ${f.mockHistoryEvents.length} (${tally(f.mockHistoryEvents)})`);
  console.log(`     fingerprint ${fingerprint(f.mockHistoryEvents)}`);
  for (const e of f.mockEnrollments) {
    console.log(`   enrollment → paymentStatus VOID: ${e.id} on ${e.courseId}, ${e.paymentStatus}, $${money(e.amountPaid)}, order ${e.orderId}`);
  }
  console.log('== CourseWaitlist');
  console.table(f.waitlist.map((w) => ({ id: w.id, course: w.courseId, created: ts(w.createdAt), action: decided(DECISIONS.deleteWaitlistEntry, 'delete', 'keep') })));
  console.log('== Course → soft delete');
  console.table(f.courses.map((c) => ({ slug: c.slug, title: c.title, published: c.isPublished, deleted: c.isDeleted, orders: c._count.orders, enrollments: c._count.enrollments })));
  console.log('== User (test fixtures) → delete');
  console.table(f.testUsers.map((u) => ({ id: u.id, clerkId: u.clerkId, created: ts(u.createdAt), related: Object.values(u._count).reduce((a, b) => a + b, 0) })));

  const totals = {
    'CheckoutOrder → VOID': p.orders.length + f.mockHistoryOrders.length,
    'PaymentEvent → VOID': p.events.length + f.mockHistoryEvents.length,
    'Enrollment → VOID': f.mockEnrollments.length,
    'CourseWaitlist deleted': p.waitlist.length,
    'Course soft-deleted': f.courses.length,
    'User deleted': f.testUsers.length,
    'PromoCodeUsage': f.promoUsages.length,
  };
  console.log('\n== Final counts (with current DECISIONS)');
  console.table(totals);
  console.log(`   ${MANUAL_ORDER_ID} + its payment event: ${decided(DECISIONS.voidOrderMXCVR46C278, 'VOID (+1 order, +1 event, included above)', 'keep')}`);
  console.log(`   06:17 waitlist entry: ${decided(DECISIONS.deleteWaitlistEntry, 'delete (included above)', 'keep')}`);

  const voidedRevenue = f.mockEnrollments.filter((e) => e.paymentStatus === 'COMPLETED').reduce((s, e) => s + money(e.amountPaid), 0);
  console.log('\n== Revenue (sum of Enrollment.amountPaid where COMPLETED)');
  console.table(before.byProvider);
  console.log(`   now: $${before.total} over ${before.count} enrollments`);
  console.log(`   after: $${before.total - voidedRevenue} over ${before.count - f.mockEnrollments.length} enrollments`);
  return { expectedRevenueAfter: before.total - voidedRevenue };
}

async function main() {
  console.log(`Database host: ${host}`);
  console.log(APPLY ? 'Mode: APPLY (writes, one transaction)' : 'Mode: DRY RUN (read-only transaction; pass --apply to write)');
  const undecided = Object.entries(DECISIONS).filter(([, v]) => v === null).map(([k]) => k);
  if (APPLY && undecided.length) {
    console.error(`Refusing to apply: undecided ${undecided.join(', ')}. Set them in DECISIONS first.`);
    process.exit(2);
  }

  const db = new PrismaClient({ datasources: { db: { url } } });
  try {
    await db.$transaction(
      async (tx) => {
        if (!APPLY) await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
        const rem = await remaining(tx);
        console.log(`Remaining to change: ${rem.total}`, rem.counts);
        if (rem.total === 0) {
          console.log('✔ Already applied: nothing left to change.');
          return;
        }
        const found = await discover(tx);
        const before = await revenue(tx);
        const { expectedRevenueAfter } = report(found, before);

        const problems = compareToPinned(found);
        if (problems.length) {
          console.log('\n⚠ Candidates differ from the reviewed list:');
          for (const p of problems) console.log(`   - ${p}`);
          if (APPLY) throw new Error('Refusing to apply: re-run the dry run and review again.');
        } else {
          console.log('\n✔ Candidates match the reviewed list.');
        }
        if (undecided.length) console.log(`⏳ Undecided: ${undecided.join(', ')} (--apply refuses until set).`);
        if (!APPLY) return;

        const now = new Date();
        const expect = (label: string, got: number, want: number) => {
          if (got !== want) throw new Error(`${label}: changed ${got} row(s), expected ${want}. Rolled back.`);
        };
        const voidEvent = async (e: { id: string; status: string; metadata: Prisma.JsonValue }) => {
          const meta = e.metadata && typeof e.metadata === 'object' && !Array.isArray(e.metadata) ? (e.metadata as Prisma.JsonObject) : {};
          const r = await tx.paymentEvent.updateMany({
            where: { id: e.id, status: e.status },
            data: { status: VOID, metadata: { ...meta, cleanup: { step: STEP, reason: REASON, previousStatus: e.status, at: now.toISOString() } } },
          });
          expect(`paymentEvent ${e.id}`, r.count, 1);
        };
        const p = plan(found);

        for (const o of p.orders) {
          expect(`order ${o.id}`, (await tx.checkoutOrder.updateMany({ where: { id: o.id, status: PINNED.orders[o.id] }, data: { status: VOID } })).count, 1);
        }
        const history = found.mockHistoryOrders.map((o) => o.id);
        expect(
          'mock history orders',
          (await tx.checkoutOrder.updateMany({ where: { id: { in: history }, userId: MOCK_STUDENT_ID, status: { not: VOID } }, data: { status: VOID } })).count,
          PINNED.mockHistoryOrders.count
        );
        for (const e of [...p.events, ...found.mockHistoryEvents]) await voidEvent(e);
        expect(
          'mock enrollment',
          (
            await tx.enrollment.updateMany({
              where: { id: PINNED.mockEnrollment.id, userId: MOCK_STUDENT_ID, paymentStatus: PINNED.mockEnrollment.paymentStatus },
              data: { paymentStatus: VOID },
            })
          ).count,
          1
        );
        if (p.waitlist.length) {
          expect('waitlist', (await tx.courseWaitlist.deleteMany({ where: { id: { in: PINNED.waitlist } } })).count, PINNED.waitlist.length);
        }
        expect(
          'courses',
          (await tx.course.updateMany({ where: { slug: { in: PINNED.courses } }, data: { isDeleted: true, isPublished: false, deletedAt: now, deletedBy: STEP } })).count,
          PINNED.courses.length
        );
        expect('users', (await tx.user.deleteMany({ where: { id: { in: PINNED.users } } })).count, PINNED.users.length);

        const after = await revenue(tx);
        if (after.total !== expectedRevenueAfter) {
          throw new Error(`Revenue would be $${after.total}, expected $${expectedRevenueAfter}. Rolled back.`);
        }
        console.log(`\n✔ Applied. Revenue $${before.total} → $${after.total}.`);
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
