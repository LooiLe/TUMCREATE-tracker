import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/audit-logs
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100', 10);

    const logs = await prisma.auditLog.findMany({
      take: limit,
      orderBy: { timestamp: 'desc' },
      include: { actor: true },
    });

    const formatted = logs.map(l => ({
      id: l.id,
      actorId: l.actorId || 'system',
      action: l.action,
      targetType: l.targetType as any,
      targetId: l.targetId,
      details: l.details || undefined,
      timestamp: l.timestamp.toISOString(),
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/audit-logs
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, actorId, action, targetType, targetId, details, timestamp } = body;

    if (!action || !targetType || !targetId) {
      return NextResponse.json(
        { success: false, error: 'Missing required audit fields: action, targetType, targetId' },
        { status: 400 }
      );
    }

    // Verify actorId exists in the User table to prevent Foreign Key constraint violations
    let validActorId: string | null = null;
    if (actorId && actorId !== 'system') {
      try {
        const userExists = await prisma.user.findUnique({
          where: { id: actorId },
          select: { id: true },
        });
        if (userExists) {
          validActorId = userExists.id;
        }
      } catch (checkErr) {
        console.warn('Could not verify actor user existence, defaulting to system/null:', checkErr);
      }
    }

    const logId = id || `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    const log = await prisma.auditLog.upsert({
      where: { id: logId },
      update: {
        actorId: validActorId,
        action,
        targetType,
        targetId,
        details: details || null,
      },
      create: {
        id: logId,
        actorId: validActorId,
        action,
        targetType,
        targetId,
        details: details || null,
        timestamp: timestamp ? new Date(timestamp) : new Date(),
      },
    });

    const formatted = {
      id: log.id,
      actorId: log.actorId || actorId || 'system',
      action: log.action,
      targetType: log.targetType as any,
      targetId: log.targetId,
      details: log.details || undefined,
      timestamp: log.timestamp.toISOString(),
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error logging audit:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
