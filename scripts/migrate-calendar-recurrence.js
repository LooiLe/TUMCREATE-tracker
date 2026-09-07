const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Applying safe calendar recurrence schema extensions to Supabase...');
  const statements = [
    `ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "recurrence" TEXT;`,
    `ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "recurring_event_id" TEXT;`,
    `ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "original_start_time" TEXT;`,
    `ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "exception_dates" TEXT[] DEFAULT ARRAY[]::TEXT[];`,
  ];

  for (const stmt of statements) {
    try {
      await prisma.$executeRawUnsafe(stmt);
      console.log('✓ Executed:', stmt);
    } catch (e) {
      console.warn('Notice for stmt:', stmt, e.message);
    }
  }
  console.log('Recurrence columns migration complete.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
