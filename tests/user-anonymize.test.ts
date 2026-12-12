/**
 * Plan 7 part B regression tests: N-16 (deleting a user keeps financial records and anonymizes
 * the person) and L-4 (promo code money fields are exact decimals). Runs against the test
 * database with throwaway rows.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { anonymizeUser, anonymizedEmail, DELETED_USER_NAME } from '../lib/users/anonymize.ts';
import { findOrCreateUserForClerk } from '../lib/auth/user-sync.ts';
import { calculatePromoDiscount } from '../lib/payments/domain.ts';
import { generateOrderId } from '../lib/payments/sifalo.ts';
import { createTestUser, deleteTestUsers } from './helpers/fixtures.ts';

const tag = randomUUID().slice(0, 8);
const COURSE = `test-n16-${tag}`;
const LESSON = `les_n16_${tag}`;
const userIds: string[] = [];
const promoIds: string[] = [];
const read = (f: string) => readFileSync(f, 'utf8');

before(async () => {
  await prisma.course.create({
    data: {
      slug: COURSE, title: `N-16 ${tag}`, tagline: 't', category: 'frontend', image: '/assets/w-rc.jpg', description: 't',
      longDescription: 't', instructorId: 'yahye', duration: '1h', level: 'Beginner', price: '19.00', originalPrice: '19.00',
      lastUpdated: '2026', isPublished: true, isDeleted: false,
      curriculum: { create: [{ title: 'S', order: 1, lessons: { create: [{ id: LESSON, title: 'L', duration: '', type: 'video', order: 1 }] } }] },
    },
  });
});

after(async () => {
  await deleteTestUsers(userIds);
  await prisma.promoCode.deleteMany({ where: { id: { in: promoIds } } });
  await prisma.course.deleteMany({ where: { slug: COURSE } });
});

async function studentWithHistory() {
  const user = await createTestUser('n16');
  const other = await createTestUser('n16o');
  userIds.push(user.id, other.id);
  const email = user.email.toLowerCase();
  const orderId = generateOrderId();
  await prisma.checkoutOrder.create({
    data: { id: orderId, userId: user.id, courseId: COURSE, provider: 'ZAAD', providerRef: orderId, originalAmount: '19.00', finalAmount: '19.00', currency: 'USD', status: 'COMPLETED' },
  });
  await prisma.enrollment.create({ data: { userId: user.id, courseId: COURSE, paymentStatus: 'COMPLETED', amountPaid: '19.00', orderId } });
  await prisma.certificate.create({ data: { userId: user.id, courseId: COURSE } });
  await prisma.note.create({ data: { userId: user.id, lessonId: LESSON, courseId: COURSE, content: 'my private note' } });
  const thread = await prisma.discussionThread.create({ data: { courseId: COURSE, userId: user.id, title: 'Q', content: 'question' } });
  await prisma.discussionReply.create({ data: { threadId: thread.id, userId: other.id, content: 'answer from another student' } });
  await prisma.courseWaitlist.create({ data: { courseId: COURSE, email, userId: user.id } });
  await prisma.newsletterSubscriber.create({ data: { email } });
  await prisma.emailPreference.create({ data: { email } });
  await prisma.emailOutbox.create({ data: { eventKey: `n16-out-${tag}-${user.id}`, recipient: email, category: 'MARKETING', template: 'x', payload: {} } });
  await prisma.emailDelivery.create({ data: { eventKey: `n16-del-${tag}-${user.id}`, recipient: email, category: 'TRANSACTIONAL', template: 'receipt' } });
  return { user, email, orderId, threadId: thread.id };
}

describe('N-16: deleting a user anonymizes them and keeps the records', () => {
  test('personal data is removed; orders, enrollments, certificates and discussions stay', async () => {
    const { user, email, orderId, threadId } = await studentWithHistory();
    const r = await anonymizeUser(prisma, user.id);
    assert.strictEqual(r.status, 'anonymized');

    const after = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.strictEqual(after.role, 'DELETED');
    assert.strictEqual(after.email, anonymizedEmail(user.id));
    assert.strictEqual(after.name, DELETED_USER_NAME);
    assert.strictEqual(after.clerkId, null);

    assert.ok(await prisma.checkoutOrder.findUnique({ where: { id: orderId } }), 'order kept');
    assert.strictEqual(await prisma.enrollment.count({ where: { userId: user.id } }), 1, 'enrollment kept');
    assert.strictEqual(await prisma.certificate.count({ where: { userId: user.id } }), 1, 'certificate kept');
    assert.strictEqual(await prisma.discussionReply.count({ where: { threadId } }), 1, "another student's reply survives");

    assert.strictEqual(await prisma.note.count({ where: { userId: user.id } }), 0, 'notes removed');
    assert.strictEqual(await prisma.courseWaitlist.count({ where: { email } }), 0);
    assert.strictEqual(await prisma.newsletterSubscriber.count({ where: { email } }), 0);
    assert.strictEqual(await prisma.emailPreference.count({ where: { email } }), 0);
    assert.strictEqual(await prisma.emailOutbox.count({ where: { recipient: email } }), 0);
    assert.strictEqual(await prisma.emailDelivery.count({ where: { recipient: email } }), 0, 'logs keep no address');
    assert.strictEqual(await prisma.emailDelivery.count({ where: { recipient: anonymizedEmail(user.id) } }), 1);

    assert.strictEqual((await anonymizeUser(prisma, user.id)).status, 'already', 'idempotent');
  });

  test('the database refuses to delete a user who still has orders or enrollments', async () => {
    const { user } = await studentWithHistory();
    await assert.rejects(() => prisma.user.delete({ where: { id: user.id } }));
    assert.ok(await prisma.user.findUnique({ where: { id: user.id } }));
  });

  test('FU-13: a new account with the same email starts fresh', async () => {
    const { user, email } = await studentWithHistory();
    await anonymizeUser(prisma, user.id);
    const clerkId = `test_n16_new_${randomUUID().slice(0, 8)}`;
    const r = await findOrCreateUserForClerk<{ id: string }>(prisma, {
      clerkId, email, emailVerified: true, name: 'New', avatar: '/assets/w-rc.jpg', joinedDate: 'Test',
    });
    assert.strictEqual(r.status, 'created');
    if (r.status !== 'conflict') {
      userIds.push(r.user.id);
      assert.notStrictEqual(r.user.id, user.id);
    }
  });

  test('admin delete and the Clerk webhook both anonymize; the self-check works for admin-panel logins', () => {
    const del = read('app/api/admin/users/[id]/route.ts');
    assert.ok(del.includes('await anonymizeUser(prisma, id);'));
    assert.ok(!del.includes('tx.checkoutOrder.deleteMany'));
    assert.ok(del.includes("caller.user?.id === id || (Boolean(callerEmail) && user.email.toLowerCase() === callerEmail)"));
    assert.ok(read('app/api/webhooks/clerk/route.ts').includes('await anonymizeUser(prisma, row.id)'));
    assert.ok(read('app/api/admin/users/route.ts').includes("{ role: { not: 'DELETED' as const } }"));
  });
});

describe('L-4: promo code money is exact', () => {
  test('values are stored as 2-decimal amounts and the minimum order is enforced', async () => {
    const promo = await prisma.promoCode.create({
      data: { code: `N16L4${tag}`.toUpperCase(), discountType: 'PERCENTAGE', discountValue: '10', minOrderAmount: 20.1, maxDiscountAmount: '5.555' },
    });
    promoIds.push(promo.id);
    const row = await prisma.promoCode.findUniqueOrThrow({ where: { id: promo.id } });
    assert.strictEqual(row.minOrderAmount?.toString(), '20.1');
    assert.strictEqual(row.maxDiscountAmount?.toString(), '5.56', 'rounded to cents');

    const base = { code: row.code, userId: 'u', courseSlug: COURSE, promoRecord: { ...row, usage: [], targetedCourses: [] } as any };
    assert.strictEqual(calculatePromoDiscount({ ...base, basePrice: 20 }).isValid, false, 'below the minimum order');
    assert.strictEqual(calculatePromoDiscount({ ...base, basePrice: 20.1 }).isValid, true);
  });

  test('the migration converts with rounding', () => {
    const sql = read('prisma/migrations/20261212000000_financial_restrict_promo_decimal/migration.sql');
    assert.ok(sql.includes('SET DATA TYPE DECIMAL(10,2) USING round("minOrderAmount"::numeric, 2)'));
    for (const t of ['Enrollment', 'CheckoutOrder', 'PromoCodeUsage']) {
      assert.ok(sql.includes(`ALTER TABLE "${t}" ADD CONSTRAINT "${t}_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT`), t);
    }
  });
});
