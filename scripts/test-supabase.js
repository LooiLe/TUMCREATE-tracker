const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const rows = await prisma.$queryRawUnsafe('SELECT id, name, checkpoints FROM milestones WHERE id = $1', 'ms_t1_5');
    console.log('Query raw result:', rows);
    const count = await prisma.$queryRawUnsafe('SELECT count(*) FROM milestones');
    console.log('Total milestones in Supabase:', count);
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

check();
