import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { KPIStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/kpis
export async function GET(request: NextRequest) {
  try {
    const kpis = await prisma.kPI.findMany({
      orderBy: { createdAt: 'asc' },
      include: { milestones: true },
    });

    const formatted = kpis.map((k) => ({
      id: k.id,
      name: k.name,
      description: k.description || undefined,
      targetOutcome: k.targetOutcome,
      unit: k.unit || undefined,
      ownerId: k.ownerId || undefined,
      status: k.status,
      createdBy: k.createdBy,
      createdAt: k.createdAt.toISOString(),
      updatedAt: k.updatedAt.toISOString(),
      milestones: k.milestones.map((m) => ({
        id: m.id,
        kpiId: m.kpiId,
        name: m.name,
        description: m.description || undefined,
        workingAreaId: m.workingAreaId || undefined,
        ownerId: m.ownerId || undefined,
        targetDate: m.targetDate || undefined,
        status: m.status,
        createdBy: m.createdBy,
        createdAt: m.createdAt.toISOString(),
        updatedAt: m.updatedAt.toISOString(),
        completedAt: m.completedAt ? m.completedAt.toISOString() : undefined,
      })),
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/kpis
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, targetOutcome, unit, ownerId, status, createdBy } = body;

    if (!name || !targetOutcome || !createdBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, targetOutcome, createdBy' },
        { status: 400 }
      );
    }

    const kpi = await prisma.kPI.create({
      data: {
        id: id || `kpi_${Date.now()}`,
        name: name.trim(),
        description: description ? description.trim() : null,
        targetOutcome: targetOutcome.trim(),
        unit: unit ? unit.trim() : null,
        ownerId: ownerId || null,
        status: (status as KPIStatus) || 'on_track',
        createdBy,
      },
    });

    const formatted = {
      id: kpi.id,
      name: kpi.name,
      description: kpi.description || undefined,
      targetOutcome: kpi.targetOutcome,
      unit: kpi.unit || undefined,
      ownerId: kpi.ownerId || undefined,
      status: kpi.status,
      createdBy: kpi.createdBy,
      createdAt: kpi.createdAt.toISOString(),
      updatedAt: kpi.updatedAt.toISOString(),
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating KPI:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

