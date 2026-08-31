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
    const { name, targetDate, status, description } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (targetDate !== undefined) data.targetDate = new Date(targetDate);
    if (status !== undefined) data.status = status as MilestoneStatus;
    if (description !== undefined) data.description = description ? description.trim() : null;

    const updated = await prisma.milestone.update({
      where: { id },
      data,
    });

    const formatted = {
      id: updated.id,
      projectId: updated.projectId,
      name: updated.name,
      targetDate: updated.targetDate.toISOString().split('T')[0],
      status: updated.status,
      description: updated.description || undefined,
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
