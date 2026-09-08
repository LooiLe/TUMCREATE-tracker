import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const start = Date.now();
  const rawDbUrl = process.env.DATABASE_URL || '';
  const isVercel = !!process.env.VERCEL;
  const vercelEnv = process.env.VERCEL_ENV || (isVercel ? 'production' : 'local');

  // Mask database password for security
  let maskedUrl = 'Not configured';
  if (rawDbUrl) {
    maskedUrl = rawDbUrl.replace(/:([^:@]+)@/, ':****@');
  }

  if (!rawDbUrl) {
    return NextResponse.json({
      status: 'error',
      connected: false,
      message: 'DATABASE_URL environment variable is missing on Vercel/environment.',
      environment: vercelEnv,
      isVercel,
      databaseUrl: maskedUrl,
      help: 'Add DATABASE_URL to your Vercel Project Settings -> Environment Variables and redeploy.',
    }, { status: 500 });
  }

  try {
    // Run live test query against Supabase
    const result = await prisma.$queryRaw<{ current_time: Date; version: string }[]>`
      SELECT NOW() as current_time, VERSION() as version;
    `;

    const latencyMs = Date.now() - start;

    // Optional table counts only if ?counts=true is requested (avoids 11 redundant queries on status badge ping)
    const { searchParams } = new URL(request.url);
    const includeCounts = searchParams.get('counts') === 'true';

    let tables: Record<string, number> | undefined = undefined;
    if (includeCounts) {
      const [
        userCount,
        workingAreaCount,
        actionCount,
        kpiCount,
        milestoneCount,
        categoryCount,
        eventCount,
        questionCount,
        answerCount,
        notificationCount,
        auditLogCount,
      ] = await Promise.all([
        prisma.user.count().catch(() => 0),
        prisma.workingArea.count().catch(() => 0),
        prisma.actionItem.count().catch(() => 0),
        prisma.kPI.count().catch(() => 0),
        prisma.milestone.count().catch(() => 0),
        prisma.calendarCategory.count().catch(() => 0),
        prisma.calendarEvent.count().catch(() => 0),
        prisma.question.count().catch(() => 0),
        prisma.questionAnswer.count().catch(() => 0),
        prisma.notification.count().catch(() => 0),
        prisma.auditLog.count().catch(() => 0),
      ]);
      tables = {
        users: userCount,
        workingAreas: workingAreaCount,
        actions: actionCount,
        kpis: kpiCount,
        milestones: milestoneCount,
        calendarCategories: categoryCount,
        events: eventCount,
        questions: questionCount,
        questionAnswers: answerCount,
        notifications: notificationCount,
        auditLogs: auditLogCount,
      };
    }

    return NextResponse.json({
      status: 'success',
      connected: true,
      message: 'Successfully connected to Supabase database (PRD v7)!',
      latencyMs: `${latencyMs}ms`,
      environment: vercelEnv,
      isVercel,
      databaseUrl: maskedUrl,
      databaseInfo: {
        timestamp: result[0]?.current_time,
        serverVersion: result[0]?.version?.split(' ')?.[0] || 'PostgreSQL',
        ...(tables ? { tables } : {}),
      }
    }, { status: 200 });

  } catch (error: any) {
    const latencyMs = Date.now() - start;
    return NextResponse.json({
      status: 'error',
      connected: false,
      message: 'Failed to connect to Supabase database from this deployment.',
      latencyMs: `${latencyMs}ms`,
      environment: vercelEnv,
      isVercel,
      databaseUrl: maskedUrl,
      errorDetails: error.message || String(error),
      errorCode: error.code || null,
    }, { status: 500 });
  }
}
