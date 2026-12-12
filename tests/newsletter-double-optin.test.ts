/**
 * Plan 8 part C regression tests (audit N-28): newsletter double opt-in. Signing up never activates
 * an address; the confirmation link (valid 7 days, single use, stored hashed) does. Runs against the
 * test database with throwaway addresses; no real email is sent.
 */
import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import {
  CONFIRM_TTL_MS,
  RESEND_COOLDOWN_MS,
  confirmSubscription,
  hashToken,
  requestSubscription,
} from '../lib/newsletter/subscribe.ts';
import { renderSubscribeConfirmEmail } from '../lib/email-templates.ts';

const emails: string[] = [];
const fresh = () => {
  const e = `test+n28-${randomUUID().slice(0, 8)}@example.test`;
  emails.push(e);
  return e;
};
const read = (f: string) => readFileSync(f, 'utf8');

after(async () => {
  await prisma.newsletterSubscriber.deleteMany({ where: { email: { in: emails } } });
});

describe('N-28: signing up', () => {
  test('a new address is not subscribed until the link is clicked; only a hash is stored', async () => {
    const email = fresh();
    const r = await requestSubscription(prisma, email);
    assert.strictEqual(r.action, 'sent');
    const row = await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } });
    assert.strictEqual(row.active, false);
    assert.strictEqual(row.confirmTokenHash, r.action === 'sent' ? hashToken(r.token) : null);
    assert.ok(r.action === 'sent' && !JSON.stringify(row).includes(r.token), 'raw token never stored');
  });

  test('an unsubscribed address is not re-activated by signing up', async () => {
    const email = fresh();
    await prisma.newsletterSubscriber.create({ data: { email, active: false } });
    const r = await requestSubscription(prisma, email);
    assert.strictEqual(r.action, 'sent');
    assert.strictEqual((await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } })).active, false);
  });

  test('active subscribers are left alone; repeat requests within 2 minutes send nothing', async () => {
    const active = fresh();
    await prisma.newsletterSubscriber.create({ data: { email: active, active: true } });
    assert.deepStrictEqual(await requestSubscription(prisma, active), { action: 'already_active' });

    const email = fresh();
    const now = new Date();
    assert.strictEqual((await requestSubscription(prisma, email, now)).action, 'sent');
    assert.deepStrictEqual(await requestSubscription(prisma, email, new Date(now.getTime() + 30_000)), { action: 'cooldown' });
    assert.strictEqual((await requestSubscription(prisma, email, new Date(now.getTime() + RESEND_COOLDOWN_MS + 1000))).action, 'sent');
  });
});

describe('N-28: confirming', () => {
  test('the link activates the address once', async () => {
    const email = fresh();
    const r = await requestSubscription(prisma, email);
    if (r.action !== 'sent') return assert.fail('not sent');
    const c = await confirmSubscription(prisma, r.token);
    assert.deepStrictEqual(c, { status: 'confirmed', email, firstTime: true });
    const row = await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } });
    assert.strictEqual(row.active, true);
    assert.ok(row.confirmedAt);
    assert.strictEqual(row.confirmTokenHash, null);
    assert.deepStrictEqual(await confirmSubscription(prisma, r.token), { status: 'invalid' }, 'single use');
  });

  test('expired, unknown and malformed tokens are refused', async () => {
    const email = fresh();
    const issued = new Date();
    const r = await requestSubscription(prisma, email, issued);
    if (r.action !== 'sent') return assert.fail('not sent');
    assert.deepStrictEqual(await confirmSubscription(prisma, r.token, new Date(issued.getTime() + CONFIRM_TTL_MS + 1000)), { status: 'expired' });
    assert.deepStrictEqual(await confirmSubscription(prisma, 'a'.repeat(64)), { status: 'invalid' });
    assert.deepStrictEqual(await confirmSubscription(prisma, 'not-a-token'), { status: 'invalid' });
    assert.strictEqual((await prisma.newsletterSubscriber.findUniqueOrThrow({ where: { email } })).active, false);
  });
});

describe('N-28: routes and email', () => {
  test('the sign-up answer is the same for every address and nothing is activated there', () => {
    const src = read('app/api/subscribe/route.ts');
    assert.ok(src.includes('return NextResponse.json({ success: true, message: NEUTRAL_MESSAGE });'));
    assert.ok(!src.includes('active: true'), 'never activates');
    assert.ok(!/already subscribed|reactivated/i.test(src), 'no membership disclosure');
    assert.ok(src.includes('sendSubscribeConfirmEmail(email, confirmUrl)'));
  });

  test('the confirm page activates and then sends the welcome email once', () => {
    const src = read('app/api/subscribe/confirm/route.ts');
    assert.ok(src.includes('confirmSubscription(prisma, token)'));
    assert.ok(src.includes('if (result.firstTime)'));
    assert.ok(src.includes('checkPublicApiRateLimit(`subscribe_confirm:'));
  });

  test('the confirmation email contains the link and an "ignore if not you" note', () => {
    const url = 'https://www.bitscholar.academy/api/subscribe/confirm?token=abc&x=<b>';
    const m = renderSubscribeConfirmEmail({ confirmUrl: url });
    assert.ok(m.text.includes(url));
    assert.ok(m.html.includes('token=abc&amp;x=&lt;b&gt;'), 'link is escaped in HTML');
    assert.ok(/ignore this email/i.test(m.text));
  });
});
