import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ActionPriority, ActionStatus } from '@prisma/client';
import { sendActionAlertEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

// GET /api/actions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const ownerId = searchParams.get('ownerId');
    const workingAreaId = searchParams.get('workingAreaId');
    const status = searchParams.get('status') as ActionStatus | null;
    const priority = searchParams.get('priority') as ActionPriority | null;
    const category = searchParams.get('category');

    const where: any = {};
    if (ownerId) where.ownerId = ownerId;
    if (workingAreaId) where.workingAreaId = workingAreaId;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (category) where.category = category;

    const actions = await prisma.actionItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, name: true, email: true, role: true, availabilityStatus: true } },
        workingArea: { select: { id: true, name: true } },
      },
    });

    const todayStr = new Date().toISOString().split('T')[0];

    // Auto-expire overdue actions that are past deadline and not completed
    const overdueActionIds = actions
      .filter((a) => a.dueDate && a.dueDate < todayStr && a.status !== 'completed' && a.status !== 'expired')
      .map((a) => a.id);

    if (overdueActionIds.length > 0) {
      await prisma.actionItem.updateMany({
        where: { id: { in: overdueActionIds } },
        data: { status: 'expired' },
      }).catch((e) => console.error('[AutoExpire Actions Error]', e));
    }

    const formatted = actions.map((a) => {
      const isPastDeadline = Boolean(a.dueDate && a.dueDate < todayStr && a.status !== 'completed');
      return {
        id: a.id,
        title: a.title,
        notes: a.notes || undefined,
        ownerId: a.ownerId,
        owner: a.owner,
        category: a.category || 'research',
        subCategory: a.subCategory || undefined,
        workingAreaId: a.workingAreaId || undefined,
        workingArea: a.workingArea || undefined,
        priority: a.priority,
        status: isPastDeadline ? 'expired' : a.status,
        dueDate: a.dueDate || undefined,
        createdBy: a.createdBy,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
        completedAt: a.completedAt ? a.completedAt.toISOString() : undefined,
        checkpointId: a.checkpointId || undefined,
        milestoneId: a.milestoneId || undefined,
        contributionPercentage: a.contributionPercentage ?? undefined,
      };
    });

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/actions
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      title,
      notes,
      ownerId,
      workingAreaId,
      category,
      subCategory,
      priority,
      status,
      dueDate,
      createdBy,
      checkpointId,
      milestoneId,
      contributionPercentage,
      sendEmailAlert,
      actorId,
    } = body;

    const isNonResearch = category === 'non_research';

    if (!title || !ownerId || !createdBy || (!isNonResearch && !workingAreaId)) {
      return NextResponse.json(
        { success: false, error: isNonResearch ? 'Missing required fields: title, ownerId, createdBy' : 'Missing required fields: title, ownerId, workingAreaId, createdBy' },
        { status: 400 }
      );
    }

    const todayStr = new Date().toISOString().split('T')[0];

    const action = await prisma.actionItem.create({
      data: {
        id: id || `act_${Date.now()}`,
        title: title.trim(),
        notes: notes ? notes.trim() : null,
        ownerId,
        category: category || 'research',
        subCategory: subCategory ? subCategory.trim() : null,
        workingAreaId: isNonResearch ? null : (workingAreaId || null),
        priority: (priority as ActionPriority) || 'medium',
        status: (dueDate && dueDate < todayStr && status !== 'completed') ? 'expired' : ((status as ActionStatus) || 'todo'),
        dueDate: dueDate || null,
        createdBy,
        checkpointId: checkpointId || null,
        milestoneId: milestoneId || null,
        contributionPercentage: contributionPercentage !== undefined && contributionPercentage !== null && contributionPercentage !== '' ? Number(contributionPercentage) : null,
      },
    });

    const formatted = {
      id: action.id,
      title: action.title,
      notes: action.notes || undefined,
      ownerId: action.ownerId,
      category: action.category || 'research',
      subCategory: action.subCategory || undefined,
      workingAreaId: action.workingAreaId || undefined,
      priority: action.priority,
      status: action.status,
      dueDate: action.dueDate || undefined,
      createdBy: action.createdBy,
      createdAt: action.createdAt.toISOString(),
      updatedAt: action.updatedAt.toISOString(),
      completedAt: action.completedAt ? action.completedAt.toISOString() : undefined,
      checkpointId: action.checkpointId || undefined,
      milestoneId: action.milestoneId || undefined,
      contributionPercentage: action.contributionPercentage ?? undefined,
    };

    // Send email alert to assignee if requested by admin and not assigned to self
    const isSelfAssignment = ownerId === (actorId || createdBy);
    if (sendEmailAlert && !isSelfAssignment) {
      try {
        const [recipient, actor, workingArea] = await Promise.all([
          prisma.user.findUnique({ where: { id: ownerId } }),
          prisma.user.findUnique({ where: { id: actorId || createdBy } }),
          workingAreaId ? prisma.workingArea.findUnique({ where: { id: workingAreaId } }) : null,
        ]);

        if (recipient && recipient.email) {
          console.log(`[Action API POST] Dispatching assignment alert email to ${recipient.email} for action "${action.title}"`);
          const sendResult = await sendActionAlertEmail({
            type: 'created',
            recipientEmail: recipient.email,
            recipientName: recipient.name || 'Team Member',
            actorName: actor?.name || 'Administrator',
            action: {
              id: action.id,
              title: action.title,
              notes: action.notes,
              priority: action.priority,
              status: action.status,
              dueDate: action.dueDate,
              workingAreaName: workingArea?.name || null,
              category: action.category,
            },
          });
          console.log('[Action API POST] Email dispatch result:', sendResult);
        } else {
          console.warn(`[Action API POST] Assignee ${ownerId} has no email configured or not found.`);
        }
      } catch (emailErr) {
        console.error('[Action API POST] Failed to dispatch assignment email alert:', emailErr);
      }
    } else if (sendEmailAlert && isSelfAssignment) {
      console.log(`[Action API POST] Skipped email alert because assignee is self (${ownerId}).`);
    }

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating action:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
