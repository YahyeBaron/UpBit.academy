/** Plan 3.4 regression tests: unknown certificate IDs must 404, not render a demo certificate (H-2). */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';
import { findPublicCertificate } from '../lib/certificates/public.ts';
import { testUserPool } from './helpers/fixtures.ts';

const users = testUserPool('cert404');
const COURSE = `test-cert404-${randomUUID().slice(0, 8)}`;
let cert: { id: string; verificationCode: string };

before(async () => {
  await prisma.course.create({
    data: {
      slug: COURSE,
      title: 'Certificate 404 test course',
      tagline: 'test',
      category: 'frontend',
      image: '/assets/w-rc.jpg',
      description: 'test',
      longDescription: 'test',
      instructorId: 'yahye',
      duration: '1h',
      level: 'Beginner',
      price: '0',
      originalPrice: '0',
      lastUpdated: '2026',
    },
  });
  const userId = await users.next();
  cert = await prisma.certificate.create({ data: { userId, courseId: COURSE }, select: { id: true, verificationCode: true } });
});

after(async () => {
  await users.cleanup(); // cascades the certificate
  await prisma.course.deleteMany({ where: { slug: COURSE } });
});

describe('H-2: certificate page shows only real certificates', () => {
  test('H-2: an unknown ID returns null (the page calls notFound)', async () => {
    assert.strictEqual(await findPublicCertificate('anything'), null);
    assert.strictEqual(await findPublicCertificate(`cert-${randomUUID()}`), null);
    assert.strictEqual(await findPublicCertificate(''), null);
    assert.strictEqual(await findPublicCertificate('x'.repeat(500)), null);
  });

  test('H-2: a real certificate is found by ID and by verification code, without the email', async () => {
    for (const key of [cert.id, cert.verificationCode]) {
      const found = await findPublicCertificate(key);
      assert.strictEqual(found?.id, cert.id);
      assert.strictEqual(found?.course.slug, COURSE);
      assert.ok(found?.user.name);
      assert.ok(!('email' in (found?.user ?? {})));
    }
  });

  test('H-2: the page has no demo fallback and 404s when the certificate is missing', () => {
    const src = readFileSync('app/certificates/[id]/page.tsx', 'utf8');
    assert.ok(src.includes('notFound()'));
    for (const demo of ['Verified Learner', 'Full Stack Web Development Masterclass', 'BITSCHOLAR-CERT-2026-VERIFIED', 'cert-demo']) {
      assert.ok(!src.includes(demo), `demo text "${demo}" is still in the page`);
    }
  });
});
