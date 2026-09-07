const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// We can read mock-data.ts or import it if transpiled, or parse it directly
const fs = require('fs');
const path = require('path');

async function seedCheckpoints() {
  console.log('Seeding milestone checkpoints into Supabase PostgreSQL...');
  
  // Read mock-data.ts and extract INITIAL_MILESTONES
  const mockDataContent = fs.readFileSync(path.join(__dirname, '../src/lib/mock-data.ts'), 'utf-8');
  
  // Extract the JSON-like structure of INITIAL_MILESTONES
  const match = mockDataContent.match(/export const INITIAL_MILESTONES: Milestone\[\] = (\[[\s\S]*?\n\];)/);
  if (!match) {
    console.error('Could not find INITIAL_MILESTONES in mock-data.ts');
    return;
  }
  
  // Evaluate the array safely by converting TS types
  let arrayStr = match[1].replace(/;\s*$/, '');
  // Clean comments
  arrayStr = arrayStr.replace(/\/\/.*$/gm, '');
  
  const milestones = eval(arrayStr);
  console.log(`Found ${milestones.length} milestones in mock-data.ts`);

  let updatedCount = 0;
  for (const m of milestones) {
    if (m.checkpoints && m.checkpoints.length > 0) {
      const checkpointsJson = JSON.stringify(m.checkpoints);
      await prisma.$executeRawUnsafe(
        `UPDATE "milestones" SET "checkpoints" = $1 WHERE "id" = $2`,
        checkpointsJson,
        m.id
      );
      updatedCount++;
    }
  }

  console.log(`✓ Successfully updated ${updatedCount} milestones with checkpoints in Supabase!`);

  // Verify
  const count = await prisma.$queryRawUnsafe(
    'SELECT count(*) FROM "milestones" WHERE "checkpoints" IS NOT NULL'
  );
  console.log('Total milestones with checkpoints in Supabase:', count[0].count);
}

seedCheckpoints()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
