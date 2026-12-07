/**
 * create-admin.ts
 * Run with: ADMIN_PASSWORD='<at least 16 chars>' npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/create-admin.ts
 *
 * Creates or resets the Admin record used for the /admin portal login.
 * ADMIN_PASSWORD is required (no default) and is never printed (audit N-5).
 */

import { PrismaClient } from '@prisma/client';
import { hashAdminPassword, requireAdminPasswordFromEnv } from '../lib/admin-password';

const prisma = new PrismaClient();

const ADMIN_USERNAME = 'yahyebaron';
const ADMIN_EMAIL = 'admin@bitscholar.academy';
async function main() {
  const adminPassword = requireAdminPasswordFromEnv();
  console.log('🔐 Creating/resetting Super Admin account...\n');

  const passwordHash = await hashAdminPassword(adminPassword);

  const admin = await prisma.admin.upsert({
    where: { username: ADMIN_USERNAME },
    update: {
      passwordHash,
      isActive: true,
      email: ADMIN_EMAIL,
    },
    create: {
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
  });

  console.log('✅ Admin account ready:\n');
  console.log(`   Username : ${ADMIN_USERNAME}`);
  console.log(`   Email    : ${ADMIN_EMAIL}`);
  console.log('   Password : (from ADMIN_PASSWORD, not shown)');
  console.log(`   ID       : ${admin.id}`);
  console.log(`\n🔗 Login at: http://localhost:3000/admin/login`);
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
