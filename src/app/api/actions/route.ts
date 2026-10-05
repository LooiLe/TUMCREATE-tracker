import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ActionPriority, ActionStatus } from '@prisma/client';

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

    const formatted = actions.map((a) => ({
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
      status: a.status,
      dueDate: a.dueDate || undefined,
      createdBy: a.createdBy,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
      completedAt: a.completedAt ? a.completedAt.toISOString() : undefined,
      checkpointId: a.checkpointId || undefined,
      milestoneId: a.milestoneId || undefined,
      contributionPercentage: a.contributionPercentage ?? undefined,
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/actions
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, title, notes, ownerId, workingAreaId, category, subCategory, priority, status, dueDate, createdBy, checkpointId, milestoneId, contributionPercentage } = body;

    const isNonResearch = category === 'non_research';

    if (!title || !ownerId || !createdBy || (!isNonResearch && !workingAreaId)) {
      return NextResponse.json(
        { success: false, error: isNonResearch ? 'Missing required fields: title, ownerId, createdBy' : 'Missing required fields: title, ownerId, workingAreaId, createdBy' },
        { status: 400 }
      );
    }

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
        status: (status as ActionStatus) || 'todo',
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

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating action:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
