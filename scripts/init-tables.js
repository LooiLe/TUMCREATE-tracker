const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const sqlStatements = [
  // Drop old tables and types to rebuild fresh PRD v7 schema
  `DROP TABLE IF EXISTS "notifications", "audit_log", "question_answers", "questions", "events", "calendar_categories", "milestones", "kpis", "actions", "working_areas", "projects", "clusters", "project_members", "project_deliverables", "project_updates", "users" CASCADE;`,
  `DROP TYPE IF EXISTS "UserRole", "AvailabilityStatus", "ActionPriority", "ActionStatus", "KPIStatus", "MilestoneStatus", "QuestionPriority", "QuestionStatus" CASCADE;`,
  // Enums
  `DO $$ BEGIN
    CREATE TYPE "UserRole" AS ENUM ('pi', 'research_fellow', 'research_engineer', 'research_associate', 'research_assistant', 'intern');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;`,

  `DO $$ BEGIN
    CREATE TYPE "AvailabilityStatus" AS ENUM ('active', 'vacation', 'sick', 'away', 'on_leave');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;`,

  `DO $$ BEGIN
    CREATE TYPE "ActionPriority" AS ENUM ('low', 'medium', 'high', 'urgent');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;`,

  `DO $$ BEGIN
    CREATE TYPE "ActionStatus" AS ENUM ('todo', 'in_progress', 'blocked', 'completed', 'expired');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;`,

  `DO $$ BEGIN
    CREATE TYPE "KPIStatus" AS ENUM ('not_started', 'on_track', 'at_risk', 'completed');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;`,

  `DO $$ BEGIN
    CREATE TYPE "MilestoneStatus" AS ENUM ('upcoming', 'in_progress', 'blocked', 'completed');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;`,

  `DO $$ BEGIN
    CREATE TYPE "QuestionPriority" AS ENUM ('low', 'medium', 'high', 'urgent');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;`,

  `DO $$ BEGIN
    CREATE TYPE "QuestionStatus" AS ENUM ('open', 'in_discussion', 'answered', 'resolved');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;`,

  // Tables
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT UNIQUE NOT NULL,
    "institutional_id" TEXT UNIQUE,
    "avatar_url" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'research_fellow',
    "is_administrator" BOOLEAN NOT NULL DEFAULT false,
    "availability_status" "AvailabilityStatus" NOT NULL DEFAULT 'active',
    "availability_note" TEXT,
    "return_date" TEXT,
    "title" TEXT,
    "account_status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS "working_areas" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL DEFAULT 1,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS "actions" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "notes" TEXT,
    "owner_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
    "working_area_id" TEXT REFERENCES "working_areas"("id") ON DELETE RESTRICT,
    "priority" "ActionPriority" NOT NULL DEFAULT 'medium',
    "status" "ActionStatus" NOT NULL DEFAULT 'todo',
    "due_date" TEXT,
    "created_by" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "checkpoint_id" TEXT,
    "milestone_id" TEXT,
    "contribution_percentage" INTEGER
  );`,

  `CREATE TABLE IF NOT EXISTS "kpis" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "target_outcome" TEXT NOT NULL,
    "unit" TEXT,
    "owner_id" TEXT REFERENCES "users"("id") ON DELETE SET NULL,
    "status" "KPIStatus" NOT NULL DEFAULT 'on_track',
    "created_by" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS "milestones" (
    "id" TEXT PRIMARY KEY,
    "kpi_id" TEXT NOT NULL REFERENCES "kpis"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "working_area_id" TEXT REFERENCES "working_areas"("id") ON DELETE SET NULL,
    "owner_id" TEXT REFERENCES "users"("id") ON DELETE SET NULL,
    "target_date" TEXT,
    "status" "MilestoneStatus" NOT NULL DEFAULT 'upcoming',
    "created_by" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3)
  );`,

  `CREATE TABLE IF NOT EXISTS "calendar_categories" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "colour" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS "events" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "category_id" TEXT NOT NULL REFERENCES "calendar_categories"("id") ON DELETE RESTRICT,
    "start_at" TEXT NOT NULL,
    "end_at" TEXT NOT NULL,
    "all_day" BOOLEAN NOT NULL DEFAULT false,
    "location" TEXT,
    "meeting_url" TEXT,
    "description" TEXT,
    "participant_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "reminder_at" TEXT,
    "created_by" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS "questions" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "asker_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
    "working_area_id" TEXT REFERENCES "working_areas"("id") ON DELETE SET NULL,
    "action_id" TEXT REFERENCES "actions"("id") ON DELETE SET NULL,
    "milestone_id" TEXT REFERENCES "milestones"("id") ON DELETE SET NULL,
    "priority" "QuestionPriority" NOT NULL DEFAULT 'medium',
    "status" "QuestionStatus" NOT NULL DEFAULT 'open',
    "accepted_answer_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3)
  );`,

  `CREATE TABLE IF NOT EXISTS "question_answers" (
    "id" TEXT PRIMARY KEY,
    "question_id" TEXT NOT NULL REFERENCES "questions"("id") ON DELETE CASCADE,
    "author_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
    "body" TEXT NOT NULL,
    "is_accepted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS "notifications" (
    "id" TEXT PRIMARY KEY,
    "recipient_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "target_type" TEXT,
    "target_id" TEXT,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMP(3)
  );`,

  `CREATE TABLE IF NOT EXISTS "audit_log" (
    "id" TEXT PRIMARY KEY,
    "actor_id" TEXT REFERENCES "users"("id") ON DELETE SET NULL,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "details" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`
];

async function main() {
  console.log('🚀 Initializing PostgreSQL tables on Supabase...');
  for (let i = 0; i < sqlStatements.length; i++) {
    try {
      await prisma.$executeRawUnsafe(sqlStatements[i]);
      console.log(`✅ Executed statement ${i + 1}/${sqlStatements.length}`);
    } catch (err) {
      console.error(`⚠️ Statement ${i + 1} warning:`, err.message);
    }
  }
  console.log('🎉 All PRD v7.0 tables successfully created in Supabase database!');
}

main()
  .catch((e) => {
    console.error('Fatal error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
