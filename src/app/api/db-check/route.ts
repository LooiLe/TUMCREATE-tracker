import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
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

    // Query table counts
    const [userCount, projectCount] = await Promise.all([
      prisma.user.count().catch(() => 0),
      prisma.project.count().catch(() => 0),
    ]);

    const latencyMs = Date.now() - start;

    return NextResponse.json({
      status: 'success',
      connected: true,
      message: 'Successfully connected to Supabase database!',
      latencyMs: `${latencyMs}ms`,
      environment: vercelEnv,
      isVercel,
      databaseUrl: maskedUrl,
      databaseInfo: {
        timestamp: result[0]?.current_time,
        serverVersion: result[0]?.version?.split(' ')?.[0] || 'PostgreSQL',
        tables: {
          users: userCount,
          projects: projectCount,
        }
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
