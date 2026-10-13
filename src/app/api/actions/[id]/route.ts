import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ActionPriority, ActionStatus } from '@prisma/client';
import {
  sendActionAlertEmail,
  ActionDiffItem,
  formatStatusLabel,
  formatPriorityLabel,
} from '@/lib/email';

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
      sendEmailAlert,
      actorId,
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

    // If email alert requested, fetch existing state before applying updates
    const previousAction = sendEmailAlert
      ? await prisma.actionItem.findUnique({
          where: { id },
          include: {
            owner: { select: { id: true, name: true, email: true } },
            workingArea: { select: { id: true, name: true } },
          },
        })
      : null;

    const updated = await prisma.actionItem.update({
      where: { id },
      data,
      include: {
        owner: { select: { id: true, name: true, email: true, role: true, availabilityStatus: true } },
        workingArea: { select: { id: true, name: true } },
      },
    });

    // Send Jira-style changelog email to assignee (only if not self-assigned)
    const isSelfAssignment = Boolean(actorId && updated.ownerId === actorId);
    if (sendEmailAlert && previousAction && !isSelfAssignment) {
      try {
        const diffs: ActionDiffItem[] = [];

        // Title diff
        if (data.title !== undefined && data.title !== previousAction.title) {
          diffs.push({
            field: 'Title',
            oldValue: previousAction.title,
            newValue: data.title,
          });
        }

        // Status diff
        if (data.status !== undefined && data.status !== previousAction.status) {
          diffs.push({
            field: 'Status',
            oldValue: formatStatusLabel(previousAction.status),
            newValue: formatStatusLabel(data.status),
          });
        }

        // Priority diff
        if (data.priority !== undefined && data.priority !== previousAction.priority) {
          diffs.push({
            field: 'Priority',
            oldValue: formatPriorityLabel(previousAction.priority),
            newValue: formatPriorityLabel(data.priority),
          });
        }

        // Due Date diff
        const oldDue = previousAction.dueDate || '';
        const newDue = data.dueDate !== undefined ? (data.dueDate || '') : oldDue;
        if (data.dueDate !== undefined && oldDue !== newDue) {
          diffs.push({
            field: 'Due Date',
            oldValue: previousAction.dueDate || 'None',
            newValue: data.dueDate || 'None',
          });
        }

        // Working Area diff
        if (data.workingAreaId !== undefined && data.workingAreaId !== previousAction.workingAreaId) {
          diffs.push({
            field: 'Working Area',
            oldValue: previousAction.workingArea?.name || 'None',
            newValue: updated.workingArea?.name || 'None',
          });
        }

        // Category diff
        if (data.category !== undefined && data.category !== previousAction.category) {
          diffs.push({
            field: 'Category',
            oldValue: previousAction.category === 'non_research' ? 'Non-Research' : 'Research',
            newValue: data.category === 'non_research' ? 'Non-Research' : 'Research',
          });
        }

        // Notes diff
        const oldNotes = (previousAction.notes || '').trim();
        const newNotes = data.notes !== undefined ? (data.notes || '').trim() : oldNotes;
        if (data.notes !== undefined && oldNotes !== newNotes) {
          diffs.push({
            field: 'Notes / Description',
            oldValue: oldNotes || 'None',
            newValue: newNotes || 'None',
          });
        }

        // Owner (Reassignment) diff
        if (data.ownerId !== undefined && data.ownerId !== previousAction.ownerId) {
          diffs.push({
            field: 'Assignee',
            oldValue: previousAction.owner?.name || 'Unassigned',
            newValue: updated.owner?.name || 'Unassigned',
          });
        }

        // Completion Note diff
        if (data.completionComment) {
          diffs.push({
            field: 'Completion Note',
            oldValue: 'None',
            newValue: data.completionComment,
          });
        }

        // Completion Deliverable / Link diff
        if (data.completionOutput) {
          diffs.push({
            field: 'Completion Deliverable / Link',
            oldValue: 'None',
            newValue: data.completionOutput,
          });
        }

        // Resolve actor name
        const actor = actorId ? await prisma.user.findUnique({ where: { id: actorId } }) : null;
        const actorName = actor?.name || 'Administrator';

        // Notify current assignee if they have an email address
        if (updated.owner?.email) {
          console.log(`[Action API PATCH] Dispatching update alert email to ${updated.owner.email} (${diffs.length} diffs detected)`);
          const sendResult = await sendActionAlertEmail({
            type: 'updated',
            recipientEmail: updated.owner.email,
            recipientName: updated.owner.name,
            actorName,
            action: {
              id: updated.id,
              title: updated.title,
              notes: updated.notes,
              priority: updated.priority,
              status: updated.status,
              dueDate: updated.dueDate,
              workingAreaName: updated.workingArea?.name,
              category: updated.category,
            },
            diffs,
          });
          console.log('[Action API PATCH] Email dispatch result:', sendResult);
        } else {
          console.warn(`[Action API PATCH] Assignee ${updated.ownerId} has no email configured.`);
        }
      } catch (emailErr) {
        console.error('[Action API PATCH] Failed to dispatch update email alert:', emailErr);
      }
    } else if (sendEmailAlert && isSelfAssignment) {
      console.log(`[Action API PATCH] Skipped email alert because assignee is self (${updated.ownerId}).`);
    }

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
