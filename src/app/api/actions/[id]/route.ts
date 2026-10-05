import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ActionPriority, ActionStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/actions/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const {
      title,
      notes,
      ownerId,
      workingAreaId,
      category,
      subCategory,
      priority,
      status,
      dueDate,
      completedBy,
      completionComment,
      completionOutput,
      checkpointId,
      milestoneId,
      contributionPercentage,
    } = body;

    const data: any = {};
    if (title !== undefined) data.title = title.trim();
    if (notes !== undefined) data.notes = notes && typeof notes === 'string' && notes.trim() ? notes.trim() : null;
    if (ownerId !== undefined) data.ownerId = ownerId;
    if (category !== undefined) data.category = category;
    if (subCategory !== undefined) data.subCategory = subCategory && typeof subCategory === 'string' && subCategory.trim() ? subCategory.trim() : null;
    if (workingAreaId !== undefined) data.workingAreaId = workingAreaId || null;
    if (priority !== undefined) data.priority = priority as ActionPriority;
    if (dueDate !== undefined) data.dueDate = dueDate && typeof dueDate === 'string' && dueDate.trim() ? dueDate.trim() : null;
    if (checkpointId !== undefined) data.checkpointId = checkpointId || null;
    if (milestoneId !== undefined) data.milestoneId = milestoneId || null;
    if (contributionPercentage !== undefined) {
      data.contributionPercentage = contributionPercentage !== null && contributionPercentage !== '' ? Number(contributionPercentage) : null;
    }

    if (status !== undefined) {
      data.status = status as ActionStatus;
      if (status === 'completed') {
        data.completedAt = new Date();
        if (completedBy !== undefined) data.completedBy = completedBy || null;
        if (completionComment !== undefined) data.completionComment = completionComment && typeof completionComment === 'string' && completionComment.trim() ? completionComment.trim() : null;
        if (completionOutput !== undefined) data.completionOutput = completionOutput && typeof completionOutput === 'string' && completionOutput.trim() ? completionOutput.trim() : null;
      } else {
        data.completedAt = null;
        data.completedBy = null;
      }
    } else {
      if (completedBy !== undefined) data.completedBy = completedBy || null;
      if (completionComment !== undefined) data.completionComment = completionComment && typeof completionComment === 'string' && completionComment.trim() ? completionComment.trim() : null;
      if (completionOutput !== undefined) data.completionOutput = completionOutput && typeof completionOutput === 'string' && completionOutput.trim() ? completionOutput.trim() : null;
    }

    const updated = await prisma.actionItem.update({
      where: { id },
      data,
      include: {
        owner: { select: { id: true, name: true, email: true, role: true, availabilityStatus: true } },
        workingArea: { select: { id: true, name: true } },
      },
    });

    const formatted = {
      id: updated.id,
      title: updated.title,
      notes: updated.notes || undefined,
      ownerId: updated.ownerId,
      owner: updated.owner,
      category: updated.category || 'research',
      subCategory: updated.subCategory || undefined,
      workingAreaId: updated.workingAreaId || undefined,
      workingArea: updated.workingArea || undefined,
      priority: updated.priority,
      status: updated.status,
      dueDate: updated.dueDate || undefined,
      createdBy: updated.createdBy,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      completedAt: updated.completedAt ? updated.completedAt.toISOString() : undefined,
      completedBy: updated.completedBy || undefined,
      completionComment: updated.completionComment || undefined,
      completionOutput: updated.completionOutput || undefined,
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    console.error('Error updating action:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE /api/actions/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await prisma.actionItem.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, message: 'Action deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
