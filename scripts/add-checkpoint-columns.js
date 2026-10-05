const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Connecting to database...');
  try {
    console.log('Adding checkpoint_id column...');
    await prisma.$executeRawUnsafe(`ALTER TABLE "actions" ADD COLUMN IF NOT EXISTS "checkpoint_id" TEXT;`);
    console.log('Adding milestone_id column...');
    await prisma.$executeRawUnsafe(`ALTER TABLE "actions" ADD COLUMN IF NOT EXISTS "milestone_id" TEXT;`);
    console.log('Adding contribution_percentage column...');
    await prisma.$executeRawUnsafe(`ALTER TABLE "actions" ADD COLUMN IF NOT EXISTS "contribution_percentage" INTEGER;`);
    console.log('Successfully updated database table "actions"!');
  } catch (err) {
    console.error('Error executing migration:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
