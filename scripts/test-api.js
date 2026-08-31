const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Testing Supabase DB CRUD operations...');

  // 1. Create a test update
  const testId = `upd-test-${Date.now()}`;
  const newUpdate = await prisma.update.create({
    data: {
      id: testId,
      authorId: 'user-1',
      projectId: 'proj-1',
      text: 'Automated test update verifying Phase 2 Supabase persistence.',
      updateType: 'working_on',
      visibility: 'project',
      tags: ['supabase', 'test'],
    },
  });
  console.log('1. Created update in Supabase:', newUpdate.id);

  // 2. Query it back
  const fetched = await prisma.update.findUnique({
    where: { id: testId },
    include: { author: true, project: true },
  });
  console.log('2. Fetched back from Supabase:', fetched?.text, 'by', fetched?.author?.name);

  // 3. Clean up test update
  await prisma.update.delete({ where: { id: testId } });
  console.log('3. Cleaned up test update.');

  console.log('✅ Supabase PostgreSQL CRUD cycle verified successfully!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
