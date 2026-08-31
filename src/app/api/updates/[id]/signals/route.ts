import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CollaborationSignalType } from '@prisma/client';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// POST /api/updates/[id]/signals - Add or replace a collaboration signal
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id: updateId } = await context.params;
    const body = await request.json();
    const { id, userId, type, note } = body;

    if (!userId || !type) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: userId, type' },
        { status: 400 }
      );
    }

    // Check if a signal with this userId and type already exists on this update
    const existing = await prisma.collaborationSignal.findFirst({
      where: {
        updateId,
        userId,
        type: type as CollaborationSignalType,
      },
    });

    let signal;
    if (existing) {
      signal = await prisma.collaborationSignal.update({
        where: { id: existing.id },
        data: { note: note ? note.trim() : null },
      });
    } else {
      signal = await prisma.collaborationSignal.create({
        data: {
          id: id || `sig-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          updateId,
          userId,
          type: type as CollaborationSignalType,
          note: note ? note.trim() : null,
        },
      });
    }

    const formatted = {
      id: signal.id,
      updateId: signal.updateId,
      userId: signal.userId,
      type: signal.type,
      note: signal.note || undefined,
      createdAt: signal.createdAt.toISOString(),
    };

    return NextResponse.json({
      success: true,
      data: formatted,
    }, { status: 201 });
  } catch (err: any) {
    console.error('Error adding collaboration signal:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE /api/updates/[id]/signals?signalId=...
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { searchParams } = new URL(request.url);
    const signalId = searchParams.get('signalId');

    if (!signalId) {
      return NextResponse.json({ success: false, error: 'Missing signalId parameter' }, { status: 400 });
    }

    await prisma.collaborationSignal.delete({
      where: { id: signalId },
    });

    return NextResponse.json({ success: true, message: 'Signal removed from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
