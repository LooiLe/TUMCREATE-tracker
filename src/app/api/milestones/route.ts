import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MilestoneStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/milestones
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    const where: any = {};
    if (projectId) where.projectId = projectId;

    const milestones = await prisma.milestone.findMany({
      where,
      orderBy: { targetDate: 'asc' },
    });

    const formatted = milestones.map(m => ({
      id: m.id,
      projectId: m.projectId,
      name: m.name,
      targetDate: m.targetDate.toISOString().split('T')[0],
      status: m.status,
      description: m.description || undefined,
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/milestones
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, projectId, name, targetDate, status, description } = body;

    if (!projectId || !name || !targetDate) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: projectId, name, targetDate' },
        { status: 400 }
      );
    }

    const milestone = await prisma.milestone.create({
      data: {
        id: id || `ms-${Date.now()}`,
        projectId,
        name: name.trim(),
        targetDate: new Date(targetDate),
        status: (status as MilestoneStatus) || MilestoneStatus.upcoming,
        description: description ? description.trim() : null,
      },
    });

    const formatted = {
      id: milestone.id,
      projectId: milestone.projectId,
      name: milestone.name,
      targetDate: milestone.targetDate.toISOString().split('T')[0],
      status: milestone.status,
      description: milestone.description || undefined,
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating milestone:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
