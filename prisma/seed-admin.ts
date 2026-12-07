/**
 * Creates or resets the 'yahyebaron' admin. ADMIN_PASSWORD is required
 * (no default, at least 16 characters) and is never printed (audit N-5).
 */
import { PrismaClient } from '@prisma/client';
import { hashAdminPassword, requireAdminPasswordFromEnv } from '../lib/admin-password';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await hashAdminPassword(requireAdminPasswordFromEnv());

  const admin = await prisma.admin.upsert({
    where: { username: 'yahyebaron' },
    update: {
      passwordHash,
      isActive: true,
    },
    create: {
      username: 'yahyebaron',
      email: 'yahyebaron@bitscholar.academy',
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
  });

  console.log(`✅ Admin user "${admin.username}" seeded successfully.`);
}

main()
  .catch((e) => {
    console.error('❌ Admin seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
