/**
 * Plan 7 regression tests: N-14 (waitlist privacy), N-17 (no static fallback in production),
 * N-18 (no PgBouncer secrets in git), M-6 (dedicated unsubscribe secret), M-8 (profile update).
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import {
  generateUnsubscribeToken,
  verifyUnsubscribeToken,
  buildUnsubscribeUrl,
  MIN_UNSUBSCRIBE_SECRET_LENGTH,
} from '../lib/email-delivery.ts';
import { ProfileUpdateSchema, isAllowedAvatarUrl } from '../lib/profile.ts';

const read = (f: string) => readFileSync(f, 'utf8');

describe('N-14: the waitlist does not reveal who is on it', () => {
  const src = read('app/api/courses/[slug]/waitlist/route.ts');
  const section = (name: string) => src.slice(src.indexOf(`export async function ${name}`)).split('export async function')[1];

  test('GET checks only the signed-in user’s own address; ?email= is ignored', () => {
    assert.ok(!src.includes("searchParams.get('email')"));
    assert.ok(section('GET').includes('const targetEmail = authUser?.email?.toLowerCase();'));
  });

  test('POST says "already joined" only to the owner of the address', () => {
    assert.ok(section('POST').includes('authUser.email.toLowerCase() === email'));
    assert.ok(section('POST').includes('existing.length > 0 && !ownsEmail'));
  });

  test('both are rate limited per IP and never return internal error text', () => {
    for (const m of ['GET', 'POST']) assert.ok(section(m).includes('checkPublicApiRateLimit(`waitlist:${getClientIp(req.headers)}`)'), m);
    assert.ok(!src.includes('error?.message'));
  });
});

describe('N-17: no static catalogue in production', () => {
  test('the flag is ignored in production', () => {
    const src = read('lib/db-data.ts');
    assert.ok(src.includes('const canUseFallback = !isProduction;'));
    assert.ok(!src.includes('isProduction || allowStaticFallback'));
  });

  test('the environment validator rejects it in production', () => {
    const src = read('lib/env-validator.ts');
    assert.ok(src.includes("ALLOW_STATIC_FALLBACK must not be set in production"));
  });
});

describe('N-18: no PgBouncer secrets in git', () => {
  test('the password list and config are not tracked and are ignored', () => {
    const tracked = execSync('git ls-files docker/pgbouncer', { encoding: 'utf8' }).trim();
    assert.strictEqual(tracked, '');
    const ignore = read('.gitignore');
    assert.ok(ignore.includes('docker/pgbouncer/userlist.txt') && ignore.includes('docker/pgbouncer/pgbouncer.ini'));
  });

  test('the container builds its config from the environment with SCRAM-SHA-256', () => {
    const compose = read('docker-compose.enterprise.yml');
    assert.ok(compose.includes('AUTH_TYPE: scram-sha-256'));
    assert.ok(compose.includes('DB_PASSWORD: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}"'));
    assert.ok(!compose.includes('userlist.txt:/etc/pgbouncer'));
  });
});

describe('M-6: unsubscribe links use their own secret', () => {
  test('signed with UNSUBSCRIBE_SECRET, verified, and bound to the address', () => {
    assert.ok((process.env.UNSUBSCRIBE_SECRET || '').length >= MIN_UNSUBSCRIBE_SECRET_LENGTH, 'test env sets a secret');
    const t = generateUnsubscribeToken('A@Example.test');
    assert.ok(t && /^[0-9a-f]{64}$/.test(t));
    assert.strictEqual(verifyUnsubscribeToken('a@example.test', t!), true);
    assert.strictEqual(verifyUnsubscribeToken('b@example.test', t!), false);
    assert.ok(buildUnsubscribeUrl('a@example.test')?.includes(`token=${t}`));
  });

  test('no hardcoded fallback: without the secret no link is generated', () => {
    const saved = process.env.UNSUBSCRIBE_SECRET;
    try {
      delete process.env.UNSUBSCRIBE_SECRET;
      assert.strictEqual(generateUnsubscribeToken('a@example.test'), null);
      assert.strictEqual(buildUnsubscribeUrl('a@example.test'), undefined);
      process.env.UNSUBSCRIBE_SECRET = 'too-short';
      assert.strictEqual(generateUnsubscribeToken('a@example.test'), null);
    } finally {
      process.env.UNSUBSCRIBE_SECRET = saved;
    }
    const src = read('lib/email-delivery.ts');
    assert.ok(!src.includes('bitscholar-academy-default-secure-email-salt'));
  });

  test('links signed before M-6 (legacy key) still verify; the old hardcoded string does not', () => {
    const sign = (key: string) => crypto.createHmac('sha256', key).update('unsubscribe:old@example.test').digest('hex');
    const saved = { r: process.env.RESEND_API_KEY, c: process.env.CLERK_SECRET_KEY, s: process.env.SIFALO_WEBHOOK_SECRET };
    try {
      process.env.RESEND_API_KEY = 're_test_legacy_key';
      assert.strictEqual(verifyUnsubscribeToken('old@example.test', sign('re_test_legacy_key')), true);
      delete process.env.RESEND_API_KEY;
      delete process.env.CLERK_SECRET_KEY;
      delete process.env.SIFALO_WEBHOOK_SECRET;
      assert.strictEqual(verifyUnsubscribeToken('old@example.test', sign('bitscholar-academy-default-secure-email-salt-2026')), false);
    } finally {
      for (const [k, v] of [['RESEND_API_KEY', saved.r], ['CLERK_SECRET_KEY', saved.c], ['SIFALO_WEBHOOK_SECRET', saved.s]] as const) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  });
});

describe('M-8: profile update', () => {
  test('name is cleaned plain text, 1–100 characters', () => {
    assert.deepStrictEqual(ProfileUpdateSchema.parse({ name: '  Amina\n Yusuf ' }), { name: 'Amina Yusuf' });
    assert.ok(!ProfileUpdateSchema.safeParse({ name: '   ' }).success);
    assert.ok(!ProfileUpdateSchema.safeParse({ name: 'x'.repeat(101) }).success);
  });

  test('avatar must be an uploaded, Clerk or bundled image', () => {
    for (const ok of ['https://utfs.io/f/abc.png', 'https://abc123.ufs.sh/f/x.jpg', 'https://img.clerk.com/x', '/assets/w-rc.jpg']) {
      assert.ok(isAllowedAvatarUrl(ok), ok);
    }
    for (const bad of ['javascript:alert(1)', 'http://utfs.io/f/a.png', 'https://evil.test/a.png', '/assets/../secret.png', 'https://utfs.io.evil.test/a.png']) {
      assert.ok(!isAllowedAvatarUrl(bad), bad);
    }
  });

  test('unknown fields and empty updates are refused; only profile fields are returned', () => {
    assert.ok(!ProfileUpdateSchema.safeParse({ name: 'A', role: 'ADMIN' }).success);
    assert.ok(!ProfileUpdateSchema.safeParse({}).success);
    const route = read('app/api/user/profile/route.ts');
    assert.ok(route.includes('select: { id: true, name: true, avatar: true }'));
    assert.ok(existsSync('lib/profile.ts'));
  });
});
