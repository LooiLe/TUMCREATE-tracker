import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UpdateType, VisibilityLevel } from '@prisma/client';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/updates/[id]
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const update = await prisma.update.findUnique({
      where: { id },
      include: {
        author: true,
        project: true,
        signals: true,
        audience: true,
        documents: true,
      },
    });

    if (!update) {
      return NextResponse.json({ success: false, error: 'Update not found' }, { status: 404 });
    }

    const formatted = {
      id: update.id,
      authorId: update.authorId,
      projectId: update.projectId,
      text: update.text,
      updateType: update.updateType,
      visibility: update.visibility,
      restrictedUserIds: update.audience.map(a => a.userId),
      tags: update.tags,
      links: (update.links as any[]) || [],
      documentIds: update.documents.map(d => d.documentId),
      isResolved: update.isResolved,
      resolvedAt: update.resolvedAt ? update.resolvedAt.toISOString() : undefined,
      resolvedBy: update.resolvedById || undefined,
      resolutionNote: update.resolutionNote || undefined,
      signals: update.signals.map(s => ({
        id: s.id,
        updateId: s.updateId,
        userId: s.userId,
        type: s.type,
        note: s.note || undefined,
        createdAt: s.createdAt.toISOString(),
      })),
      createdAt: update.createdAt.toISOString(),
      updatedAt: update.updatedAt.toISOString(),
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PATCH /api/updates/[id] - Resolve blocker or modify update in Supabase
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { text, isResolved, resolvedById, resolutionNote, visibility, updateType } = body;

    const data: any = {};
    if (text !== undefined) data.text = text.trim();
    if (updateType !== undefined) data.updateType = updateType as UpdateType;
    if (visibility !== undefined) data.visibility = visibility as VisibilityLevel;
    if (isResolved !== undefined) {
      data.isResolved = isResolved;
      if (isResolved) {
        data.resolvedAt = new Date();
        data.resolvedById = resolvedById || null;
        data.resolutionNote = resolutionNote ? resolutionNote.trim() : null;
      } else {
        data.resolvedAt = null;
        data.resolvedById = null;
        data.resolutionNote = null;
      }
    }

    const updated = await prisma.update.update({
      where: { id },
      data,
      include: {
        signals: true,
        audience: true,
        documents: true,
      },
    });

    const formatted = {
      id: updated.id,
      authorId: updated.authorId,
      projectId: updated.projectId,
      text: updated.text,
      updateType: updated.updateType,
      visibility: updated.visibility,
      restrictedUserIds: updated.audience.map(a => a.userId),
      tags: updated.tags,
      links: (updated.links as any[]) || [],
      documentIds: updated.documents.map(d => d.documentId),
      isResolved: updated.isResolved,
      resolvedAt: updated.resolvedAt ? updated.resolvedAt.toISOString() : undefined,
      resolvedBy: updated.resolvedById || undefined,
      resolutionNote: updated.resolutionNote || undefined,
      signals: updated.signals.map(s => ({
        id: s.id,
        updateId: s.updateId,
        userId: s.userId,
        type: s.type,
        note: s.note || undefined,
        createdAt: s.createdAt.toISOString(),
      })),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };

    return NextResponse.json({
      success: true,
      message: 'Update updated in Supabase',
      data: formatted,
    });
  } catch (err: any) {
    console.error('Error updating update:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE /api/updates/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await prisma.update.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, message: 'Update deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
