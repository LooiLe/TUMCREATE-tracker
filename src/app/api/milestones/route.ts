import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MilestoneStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/milestones
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const kpiId = searchParams.get('kpiId');

    const where: any = {};
    if (kpiId) where.kpiId = kpiId;

    const milestones = await prisma.milestone.findMany({
      where,
      orderBy: { createdAt: 'asc' },
    });

    const formatted = milestones.map((m: any) => ({
      id: m.id,
      kpiId: m.kpiId,
      name: m.name,
      description: m.description || undefined,
      workingAreaId: m.workingAreaId || undefined,
      ownerId: m.ownerId || undefined,
      schedule: m.schedule || undefined,
      targetDate: m.targetDate || undefined,
      status: m.status,
      checkpoints: m.checkpoints ? (typeof m.checkpoints === 'string' ? JSON.parse(m.checkpoints) : m.checkpoints) : undefined,
      createdBy: m.createdBy,
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
      completedAt: m.completedAt ? m.completedAt.toISOString() : undefined,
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
    const {
      id,
      kpiId,
      name,
      description,
      workingAreaId,
      ownerId,
      schedule,
      targetDate,
      status,
      checkpoints,
      createdBy,
    } = body;

    if (!kpiId || !name || !createdBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: kpiId, name, createdBy' },
        { status: 400 }
      );
    }

    const milestone = await prisma.milestone.create({
      data: {
        id: id || `ms_${Date.now()}`,
        kpiId,
        name: name.trim(),
        description: description ? description.trim() : null,
        workingAreaId: workingAreaId || null,
        ownerId: ownerId || null,
        schedule: schedule || null,
        targetDate: targetDate || null,
        status: (status as MilestoneStatus) || 'upcoming',
        checkpoints: checkpoints ? (typeof checkpoints === 'string' ? checkpoints : JSON.stringify(checkpoints)) : null,
        createdBy,
      } as any,
    });

    const formatted = {
      id: milestone.id,
      kpiId: milestone.kpiId,
      name: milestone.name,
      description: milestone.description || undefined,
      workingAreaId: milestone.workingAreaId || undefined,
      ownerId: milestone.ownerId || undefined,
      targetDate: milestone.targetDate || undefined,
      status: milestone.status,
      createdBy: milestone.createdBy,
      createdAt: milestone.createdAt.toISOString(),
      updatedAt: milestone.updatedAt.toISOString(),
      completedAt: milestone.completedAt ? milestone.completedAt.toISOString() : undefined,
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating milestone:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

