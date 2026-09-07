const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function inspectSupabase() {
  try {
    const tables = [
      'users',
      'working_areas',
      'actions',
      'kpis',
      'milestones',
      'calendar_events',
      'calendar_categories',
      'questions',
      'question_answers',
      'notifications',
      'audit_logs',
      'otp_codes',
    ];

    console.log('=== SUPABASE DATABASE LIVE STATUS ===');
    for (const t of tables) {
      try {
        const res = await prisma.$queryRawUnsafe(`SELECT count(*) FROM "${t}"`);
        console.log(`- ${t}: ${res[0].count} records`);
      } catch (e) {
        console.log(`- ${t}: table error (${e.message})`);
      }
    }

    const checkpointsRes = await prisma.$queryRawUnsafe(
      `SELECT count(*) FROM "milestones" WHERE "checkpoints" IS NOT NULL`
    );
    console.log(`- milestones with saved checkpoints: ${checkpointsRes[0].count}`);

  } catch (err) {
    console.error('Inspection error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

inspectSupabase();
