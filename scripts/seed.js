// TUMCREATE Progress — Supabase Database Seeder (Prisma ORM)
// Dynamic loader aligned with PRD v8.0 & QUASAR Thrust 1 dataset

const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const prisma = new PrismaClient();

// Helper to dynamically load INITIAL_* constants from mock-data.ts
function loadMockData() {
  const filePath = path.join(__dirname, '..', 'src', 'lib', 'mock-data.ts');
  const tsCode = fs.readFileSync(filePath, 'utf-8');
  const jsCode = ts.transpileModule(tsCode, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;

  const mockModule = {};
  const evaluate = new Function('exports', jsCode);
  evaluate(mockModule);

  return mockModule;
}

async function main() {
  console.log('🌱 Starting TUMCREATE Progress PRD v8 / QUASAR Thrust 1 database seed...');

  const {
    INITIAL_USERS,
    INITIAL_WORKING_AREAS,
    INITIAL_ACTIONS,
    INITIAL_KPIS,
    INITIAL_MILESTONES,
    INITIAL_CALENDAR_CATEGORIES,
    INITIAL_CALENDAR_EVENTS,
    INITIAL_QUESTIONS,
    INITIAL_QUESTION_ANSWERS,
    INITIAL_NOTIFICATIONS,
    INITIAL_AUDIT_LOGS,
  } = loadMockData();

  // 1. Clean existing records in reverse dependency order
  console.log('🧹 Cleaning old records...');
  await prisma.auditLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.questionAnswer.deleteMany({});
  await prisma.question.deleteMany({});
  await prisma.calendarEvent.deleteMany({});
  await prisma.calendarCategory.deleteMany({});
  await prisma.milestone.deleteMany({});
  await prisma.kPI.deleteMany({});
  await prisma.actionItem.deleteMany({});
  await prisma.workingArea.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Insert Users
  console.log(`👤 Seeding ${INITIAL_USERS.length} Users...`);
  for (const u of INITIAL_USERS) {
    await prisma.user.create({
      data: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isAdministrator: !!u.isAdministrator,
        availabilityStatus: u.availabilityStatus || 'active',
        availabilityNote: u.availabilityNote || null,
        returnDate: u.returnDate || null,
        avatarUrl: u.avatarUrl || null,
        title: u.title || null,
        primaryWorkingAreaId: u.primaryWorkingAreaId || (u.workingAreaIds && u.workingAreaIds[0]) || null,
        workingAreaIds: u.workingAreaIds || (u.primaryWorkingAreaId ? [u.primaryWorkingAreaId] : ['general']),
        isResigned: !!u.isResigned,
        resignedDate: u.resignedDate || null,
        resignationReason: u.resignationReason || null,
        contributionsSummary: u.contributionsSummary || null,
        accountStatus: u.isResigned ? 'resigned' : 'active',
        createdAt: u.createdAt ? new Date(u.createdAt) : undefined,
      },
    });
  }

  // 3. Insert Working Areas
  console.log(`🏷️ Seeding ${INITIAL_WORKING_AREAS.length} Working Areas...`);
  for (const wa of INITIAL_WORKING_AREAS) {
    await prisma.workingArea.create({
      data: {
        id: wa.id,
        name: wa.name,
        isActive: wa.isActive !== false,
        displayOrder: wa.displayOrder || 1,
        description: wa.description || null,
      },
    });
  }

  // 4. Insert KPIs
  console.log(`🎯 Seeding ${INITIAL_KPIS.length} KPIs...`);
  for (const kpi of INITIAL_KPIS) {
    await prisma.kPI.create({
      data: {
        id: kpi.id,
        name: kpi.name,
        description: kpi.description || null,
        targetOutcome: kpi.targetOutcome,
        unit: kpi.unit || null,
        ownerId: kpi.ownerId || null,
        status: kpi.status || 'on_track',
        createdBy: kpi.createdBy || 'user_1',
        createdAt: kpi.createdAt ? new Date(kpi.createdAt) : undefined,
        updatedAt: kpi.updatedAt ? new Date(kpi.updatedAt) : undefined,
      },
    });
  }

  // 5. Insert Milestones
  console.log(`🚩 Seeding ${INITIAL_MILESTONES.length} Milestones...`);
  for (const ms of INITIAL_MILESTONES) {
    await prisma.milestone.create({
      data: {
        id: ms.id,
        kpiId: ms.kpiId,
        name: ms.name,
        description: ms.description || null,
        workingAreaId: ms.workingAreaId || null,
        ownerId: ms.ownerId || null,
        schedule: ms.schedule || null,
        targetDate: ms.targetDate || null,
        status: ms.status || 'upcoming',
        createdBy: ms.createdBy || 'user_1',
        createdAt: ms.createdAt ? new Date(ms.createdAt) : undefined,
        updatedAt: ms.updatedAt ? new Date(ms.updatedAt) : undefined,
        completedAt: ms.completedAt ? new Date(ms.completedAt) : null,
      },
    });
  }

  // 6. Insert Action Items
  console.log(`📋 Seeding ${INITIAL_ACTIONS.length} Action Items...`);
  for (const act of INITIAL_ACTIONS) {
    await prisma.actionItem.create({
      data: {
        id: act.id,
        title: act.title,
        notes: act.notes || null,
        ownerId: act.ownerId,
        workingAreaId: act.workingAreaId,
        priority: act.priority || 'medium',
        status: act.status || 'todo',
        dueDate: act.dueDate || null,
        createdBy: act.createdBy || 'user_1',
        completedAt: act.completedAt ? new Date(act.completedAt) : null,
        completedBy: act.completedBy || null,
        completionComment: act.completionComment || null,
        completionOutput: act.completionOutput || null,
        createdAt: act.createdAt ? new Date(act.createdAt) : undefined,
        updatedAt: act.updatedAt ? new Date(act.updatedAt) : undefined,
      },
    });
  }

  // 7. Insert Calendar Categories & Events
  console.log(`📅 Seeding Calendar Categories & Events...`);
  for (const cat of INITIAL_CALENDAR_CATEGORIES) {
    await prisma.calendarCategory.create({
      data: {
        id: cat.id,
        name: cat.name,
        colour: cat.colour,
        isActive: cat.isActive !== false,
        createdBy: cat.createdBy || 'user_1',
      },
    });
  }
  for (const evt of INITIAL_CALENDAR_EVENTS) {
    await prisma.calendarEvent.create({
      data: {
        id: evt.id,
        title: evt.title,
        categoryId: evt.categoryId,
        startAt: evt.startAt,
        endAt: evt.endAt,
        allDay: !!evt.allDay,
        location: evt.location || null,
        meetingUrl: evt.meetingUrl || null,
        description: evt.description || null,
        participantIds: evt.participantIds || [],
        reminderAt: evt.reminderAt || null,
        createdBy: evt.createdBy || 'user_1',
      },
    });
  }

  // 8. Insert Questions & Answers
  console.log(`❓ Seeding Questions & Answers...`);
  for (const q of INITIAL_QUESTIONS) {
    await prisma.question.create({
      data: {
        id: q.id,
        title: q.title,
        details: q.details,
        askerId: q.askerId,
        workingAreaId: q.workingAreaId || null,
        actionId: q.actionId || null,
        milestoneId: q.milestoneId || null,
        priority: q.priority || 'medium',
        status: q.status || 'open',
        acceptedAnswerId: q.acceptedAnswerId || null,
        createdAt: q.createdAt ? new Date(q.createdAt) : undefined,
        resolvedAt: q.resolvedAt ? new Date(q.resolvedAt) : null,
      },
    });
  }
  for (const ans of INITIAL_QUESTION_ANSWERS) {
    await prisma.questionAnswer.create({
      data: {
        id: ans.id,
        questionId: ans.questionId,
        authorId: ans.authorId,
        body: ans.body,
        isAccepted: !!ans.isAccepted,
        createdAt: ans.createdAt ? new Date(ans.createdAt) : undefined,
      },
    });
  }

  // 9. Insert Notifications & Audit Logs
  console.log(`🔔 Seeding Notifications & Audit Logs...`);
  for (const notif of INITIAL_NOTIFICATIONS) {
    await prisma.notification.create({
      data: {
        id: notif.id,
        recipientId: notif.recipientId,
        type: notif.type,
        title: notif.title,
        body: notif.body,
        targetType: notif.targetType || null,
        targetId: notif.targetId || null,
        isRead: !!notif.isRead,
        createdAt: notif.createdAt ? new Date(notif.createdAt) : undefined,
      },
    });
  }
  for (const log of INITIAL_AUDIT_LOGS) {
    await prisma.auditLog.create({
      data: {
        id: log.id,
        actorId: log.actorId || null,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        details: log.details || null,
        timestamp: log.timestamp ? new Date(log.timestamp) : undefined,
      },
    });
  }

  console.log('✅ Supabase database successfully seeded with QUASAR Thrust 1 dataset!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
