/**
 * Plan 2.2 regression tests (audit N-7, N-8): reading the current user never overwrites the
 * profile; a Clerk account links onto an existing row by email only when the email is verified
 * and the row has no real Clerk account. Runs against the test database with throwaway users.
 */
import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import {
  canLinkByEmail,
  findOrCreateUserForClerk,
  isClerkManagedAvatar,
  syncUserFromClerkWebhook,
  type ClerkIdentity,
} from '../lib/auth/user-sync.ts';

const tag = randomUUID().slice(0, 8);
const emails: string[] = [];

function identity(label: string, over: Partial<ClerkIdentity> = {}): ClerkIdentity {
  const email = over.email ?? `test+n8-${label}-${tag}@example.test`;
  emails.push(email);
  return {
    clerkId: `test_n8_${label}_${tag}`,
    email,
    emailVerified: true,
    name: 'Clerk Name',
    avatar: 'https://img.clerk.com/avatar.png',
    joinedDate: 'Test',
    ...over,
  };
}

async function existingRow(label: string, clerkId: string | null) {
  const email = `test+n8-row-${label}-${tag}@example.test`;
  emails.push(email);
  return prisma.user.create({
    data: { clerkId, email, name: 'Existing', avatar: '/assets/w-rc.jpg', role: 'student', joinedDate: 'Test' },
  });
}

after(async () => {
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
});

describe('Plan 2.2 rules', () => {
  test('N-8: linking needs a verified email and a row without a real Clerk account', () => {
    assert.strictEqual(canLinkByEmail(null, true), true);
    assert.strictEqual(canLinkByEmail('manual_1733', true), true);
    assert.strictEqual(canLinkByEmail(null, false), false);
    assert.strictEqual(canLinkByEmail('manual_1733', false), false);
    assert.strictEqual(canLinkByEmail('user_2abc', true), false);
  });

  test('uploaded avatars are not Clerk-managed; Clerk and default ones are', () => {
    assert.strictEqual(isClerkManagedAvatar('/assets/w-rc.jpg'), true);
    assert.strictEqual(isClerkManagedAvatar('https://img.clerk.com/x.png'), true);
    assert.strictEqual(isClerkManagedAvatar('https://utfs.io/f/abc.png'), false);
    assert.strictEqual(isClerkManagedAvatar('https://img.clerk.com.evil.test/x.png'), false);
  });
});

describe('N-7: reading the current user', () => {
  test('creates the row once, then never overwrites the profile', async () => {
    const id = identity('read');
    const first = await findOrCreateUserForClerk<{ id: string; name: string }>(prisma, id);
    assert.strictEqual(first.status, 'created');
    if (first.status === 'conflict') return;

    await prisma.user.update({
      where: { id: first.user.id },
      data: { name: 'Edited In App', avatar: 'https://utfs.io/f/mine.png' },
    });

    const second = await findOrCreateUserForClerk<{ id: string; name: string; avatar: string }>(prisma, id);
    assert.strictEqual(second.status, 'found');
    if (second.status === 'conflict') return;
    assert.strictEqual(second.user.id, first.user.id);
    assert.strictEqual(second.user.name, 'Edited In App');
    assert.strictEqual(second.user.avatar, 'https://utfs.io/f/mine.png');
  });

  test('getCurrentDbUserAsync no longer upserts on read', () => {
    const src = readFileSync('lib/db-data.ts', 'utf8');
    const body = src.slice(src.indexOf('export const getCurrentDbUserAsync'), src.indexOf('ADMIN COURSE QUERIES'));
    assert.ok(body.includes('findOrCreateUserForClerk'));
    assert.ok(!/prisma\.user\.(upsert|update)\(/.test(body), 'no user writes in the read path');
  });
});

describe('N-8: linking by email', () => {
  test('an unverified email does not link', async () => {
    const row = await existingRow('unverified', null);
    const result = await findOrCreateUserForClerk(prisma, identity('unverified', { email: row.email, emailVerified: false }));
    assert.strictEqual(result.status, 'conflict');
    const after = await prisma.user.findUniqueOrThrow({ where: { id: row.id } });
    assert.strictEqual(after.clerkId, null);
  });

  test('an existing real clerkId is never replaced', async () => {
    const realId = `user_real_${tag}`;
    const row = await existingRow('real', realId);
    const id = identity('real', { email: row.email });

    assert.strictEqual((await findOrCreateUserForClerk(prisma, id)).status, 'conflict');
    assert.strictEqual((await syncUserFromClerkWebhook(prisma, id)).status, 'conflict');
    const after = await prisma.user.findUniqueOrThrow({ where: { id: row.id } });
    assert.strictEqual(after.clerkId, realId);
  });

  test('a verified email links onto a row with no Clerk account or a manual_ placeholder', async () => {
    for (const [label, clerkId] of [['null', null], ['manual', `manual_${tag}`]] as const) {
      const row = await existingRow(label, clerkId);
      const id = identity(`link-${label}`, { email: row.email });
      const result = await findOrCreateUserForClerk<{ id: string }>(prisma, id);
      assert.strictEqual(result.status, 'linked', label);
      if (result.status === 'conflict') return;
      assert.strictEqual(result.user.id, row.id);
      const after = await prisma.user.findUniqueOrThrow({ where: { id: row.id } });
      assert.strictEqual(after.clerkId, id.clerkId);
    }
  });

  test('the webhook links the same way and does not change the clerkId of a verified-linked row again', async () => {
    const row = await existingRow('hook', null);
    const id = identity('hook', { email: row.email });
    const linked = await syncUserFromClerkWebhook(prisma, id);
    assert.notStrictEqual(linked.status, 'conflict');
    const other = identity('hook-other', { email: row.email });
    assert.strictEqual((await syncUserFromClerkWebhook(prisma, other)).status, 'conflict');
    const after = await prisma.user.findUniqueOrThrow({ where: { id: row.id } });
    assert.strictEqual(after.clerkId, id.clerkId);
  });
});

describe('Clerk webhook updates', () => {
  test('name follows Clerk, uploaded avatar is kept, a taken email is not copied', async () => {
    const id = identity('upd');
    const created = await syncUserFromClerkWebhook(prisma, id);
    assert.strictEqual(created.status, 'created');
    if (created.status === 'conflict') return;
    await prisma.user.update({ where: { id: created.user.id }, data: { avatar: 'https://utfs.io/f/up.png' } });

    const taken = await existingRow('taken', null);
    const result = await syncUserFromClerkWebhook(prisma, {
      ...id,
      name: 'New Clerk Name',
      avatar: 'https://img.clerk.com/new.png',
      email: taken.email,
    });
    assert.strictEqual(result.status, 'updated');
    const after = await prisma.user.findUniqueOrThrow({ where: { id: created.user.id } });
    assert.strictEqual(after.name, 'New Clerk Name');
    assert.strictEqual(after.avatar, 'https://utfs.io/f/up.png');
    assert.strictEqual(after.email, id.email);
  });

  test('a Clerk avatar follows Clerk and a verified new email is applied', async () => {
    const id = identity('upd2');
    const created = await syncUserFromClerkWebhook(prisma, id);
    if (created.status === 'conflict') return assert.fail('conflict');
    const newEmail = `test+n8-upd2-new-${tag}@example.test`;
    emails.push(newEmail);
    await syncUserFromClerkWebhook(prisma, { ...id, avatar: 'https://img.clerk.com/v2.png', email: newEmail });
    const after = await prisma.user.findUniqueOrThrow({ where: { id: created.user.id } });
    assert.strictEqual(after.avatar, 'https://img.clerk.com/v2.png');
    assert.strictEqual(after.email, newEmail);
  });

  test('the webhook route no longer upserts by email', () => {
    const src = readFileSync('app/api/webhooks/clerk/route.ts', 'utf8');
    assert.ok(!src.includes('where: { email: primaryEmail }'));
    assert.ok(src.includes('syncUserFromClerkWebhook'));
  });
});
