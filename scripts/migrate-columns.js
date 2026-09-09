const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Applying safe schema extensions to Supabase...');
  const statements = [
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "primary_working_area_id" TEXT;`,
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_resigned" BOOLEAN DEFAULT false;`,
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "resigned_date" TEXT;`,
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "resignation_reason" TEXT;`,
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "contributions_summary" TEXT;`,
    `ALTER TABLE "actions" ADD COLUMN IF NOT EXISTS "completed_by" TEXT;`,
    `ALTER TABLE "actions" ADD COLUMN IF NOT EXISTS "completion_comment" TEXT;`,
    `ALTER TABLE "actions" ADD COLUMN IF NOT EXISTS "completion_output" TEXT;`,
    `ALTER TABLE "actions" ADD COLUMN IF NOT EXISTS "category" TEXT DEFAULT 'research';`,
    `ALTER TABLE "actions" ADD COLUMN IF NOT EXISTS "sub_category" TEXT;`,
    `ALTER TABLE "actions" ALTER COLUMN "working_area_id" DROP NOT NULL;`,
    `ALTER TABLE "milestones" ADD COLUMN IF NOT EXISTS "schedule" TEXT;`,
    `ALTER TABLE "milestones" ADD COLUMN IF NOT EXISTS "checkpoints" TEXT;`,
    `ALTER TABLE "milestones" ADD COLUMN IF NOT EXISTS "display_order" INTEGER DEFAULT 0;`,
  ];

  for (const stmt of statements) {
    try {
      await prisma.$executeRawUnsafe(stmt);
      console.log('✓ Executed:', stmt);
    } catch (e) {
      console.warn('Notice for stmt:', stmt, e.message);
    }
  }
  console.log('Schema extension complete.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
