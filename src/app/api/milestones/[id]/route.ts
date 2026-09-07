import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MilestoneStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/milestones/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { name, description, workingAreaId, ownerId, schedule, targetDate, status, checkpoints } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description ? description.trim() : null;
    if (workingAreaId !== undefined) data.workingAreaId = workingAreaId || null;
    if (ownerId !== undefined) data.ownerId = ownerId || null;
    if (schedule !== undefined) data.schedule = schedule || null;
    if (targetDate !== undefined) data.targetDate = targetDate || null;
    if (checkpoints !== undefined) {
      data.checkpoints = Array.isArray(checkpoints) ? JSON.stringify(checkpoints) : (checkpoints || null);
    }
    if (status !== undefined) {
      data.status = status as MilestoneStatus;
      if (status === 'completed') {
        data.completedAt = new Date();
      } else {
        data.completedAt = null;
      }
    }

    const updated: any = await prisma.milestone.update({
      where: { id },
      data,
    });

    const formatted = {
      id: updated.id,
      kpiId: updated.kpiId,
      name: updated.name,
      description: updated.description || undefined,
      workingAreaId: updated.workingAreaId || undefined,
      ownerId: updated.ownerId || undefined,
      schedule: updated.schedule || undefined,
      targetDate: updated.targetDate || undefined,
      status: updated.status,
      checkpoints: updated.checkpoints ? (typeof updated.checkpoints === 'string' ? JSON.parse(updated.checkpoints) : updated.checkpoints) : undefined,
      createdBy: updated.createdBy,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      completedAt: updated.completedAt ? updated.completedAt.toISOString() : undefined,
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    console.error('Error updating milestone:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE /api/milestones/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await prisma.milestone.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, message: 'Milestone deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

