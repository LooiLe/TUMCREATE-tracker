const { PrismaClient } = require('@prisma/client');
const { execSync } = require('child_process');

const prisma = new PrismaClient();

function splitStatements(sql) {
  // Remove block comments and single line comments
  const cleanSql = sql
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter(line => !line.trim().startsWith('--'))
    .join('\n');

  // Split on semicolon followed by whitespace/newline
  return cleanSql
    .split(';')
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0);
}

async function main() {
  console.log('1. Generating SQL DDL from Prisma schema...');
  const sql = execSync('npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script', {
    encoding: 'utf-8',
  });

  const statements = splitStatements(sql);
  console.log(`2. Executing ${statements.length} SQL DDL statements against database...`);

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    const firstLine = stmt.split('\n')[0].substring(0, 60);
    try {
      await prisma.$executeRawUnsafe(stmt);
      console.log(`   [${i + 1}/${statements.length}] OK: ${firstLine}...`);
    } catch (err) {
      // Ignore if table/type/index already exists
      if (err.message && (err.message.includes('already exists') || err.message.includes('42P07') || err.message.includes('42710') || err.message.includes('42704'))) {
        console.log(`   [${i + 1}/${statements.length}] SKIPPED (already exists): ${firstLine}...`);
      } else {
        console.error(`   [${i + 1}/${statements.length}] FAILED: ${firstLine}`);
        throw err;
      }
    }
  }

  console.log('3. Database schema successfully pushed and synchronized with Supabase!');
}

main()
  .catch((err) => {
    console.error('Error applying schema:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
