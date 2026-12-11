/**
 * Plan 6.2 regression tests (audit N-24): user roles are an enum (STUDENT, INSTRUCTOR, ADMIN,
 * DELETED). The migration's conversion is rehearsed on a temporary table with the values the live
 * database has ("student", "ADMIN") plus "deleted" and an unknown value.
 */
import { test, describe, after } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.ts';

const emails: string[] = [];
after(async () => {
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
});

describe('N-24: the role column', () => {
  test('new users default to STUDENT; values outside the enum are refused', async () => {
    const email = `test+n24-${randomUUID().slice(0, 8)}@example.test`;
    emails.push(email);
    const u = await prisma.user.create({ data: { email, name: 'N24', avatar: '/a.png', joinedDate: 'Test' } });
    assert.strictEqual(u.role, 'STUDENT');
    await assert.rejects(() =>
      prisma.user.update({ where: { id: u.id }, data: { role: 'student' as unknown as 'STUDENT' } })
    );
    await assert.rejects(() => prisma.$executeRawUnsafe(`UPDATE "User" SET role = 'teacher' WHERE id = $1`, u.id));
  });

  test('the migration upper-cases existing values and fails on unknown ones', async () => {
    const sql = readFileSync('prisma/migrations/20261211180000_role_enum/migration.sql', 'utf8');
    assert.ok(sql.includes(`USING (upper("role")::"Role")`));
    assert.ok(sql.includes(`SET DEFAULT 'STUDENT'`));

    // Rehearse the same conversion on a temporary table (the enum type already exists here).
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`CREATE TEMP TABLE role_rehearsal (role TEXT NOT NULL DEFAULT 'student') ON COMMIT DROP`);
      await tx.$executeRawUnsafe(`INSERT INTO role_rehearsal (role) VALUES ('student'), ('ADMIN'), ('deleted'), ('INSTRUCTOR')`);
      await tx.$executeRawUnsafe(`ALTER TABLE role_rehearsal ALTER COLUMN role DROP DEFAULT`);
      await tx.$executeRawUnsafe(`ALTER TABLE role_rehearsal ALTER COLUMN role TYPE "Role" USING (upper(role)::"Role")`);
      const rows = await tx.$queryRawUnsafe<{ role: string }[]>(`SELECT role::text AS role FROM role_rehearsal ORDER BY role::text`);
      assert.deepStrictEqual(rows.map((r) => r.role), ['ADMIN', 'DELETED', 'INSTRUCTOR', 'STUDENT']);
    });

    await assert.rejects(() =>
      prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`CREATE TEMP TABLE role_bad (role TEXT NOT NULL) ON COMMIT DROP`);
        await tx.$executeRawUnsafe(`INSERT INTO role_bad (role) VALUES ('student'), ('teacher')`);
        await tx.$executeRawUnsafe(`ALTER TABLE role_bad ALTER COLUMN role TYPE "Role" USING (upper(role)::"Role")`);
      })
    );
  });
});

describe('N-24: code uses the enum values', () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(name)) files.push(p);
    }
  };
  walk('app');
  walk('lib');

  test('no lowercase role values are written or compared', () => {
    const offenders = files.filter((f) => /role\s*(===|!==|:)\s*'(student|deleted|instructor|admin)'/.test(readFileSync(f, 'utf8')));
    assert.deepStrictEqual(offenders, []);
  });

  test('the admin user list filters by enum role and ignores unknown filters', () => {
    const src = readFileSync('app/api/admin/users/route.ts', 'utf8');
    assert.ok(src.includes(`(['STUDENT', 'INSTRUCTOR', 'ADMIN', 'DELETED'] as const).find((r) => r === roleParam)`));
  });
});
