const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const result = await prisma.$queryRawUnsafe('SELECT NOW() as now, current_database() as db');
  console.log('Connected to Supabase DB:', result);

  const usersCount = await prisma.user.count().catch(e => `users error: ${e.message}`);
  const projectsCount = await prisma.project.count().catch(e => `projects error: ${e.message}`);
  const updatesCount = await prisma.update.count().catch(e => `updates error: ${e.message}`);
  console.log('Table counts:', { usersCount, projectsCount, updatesCount });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
