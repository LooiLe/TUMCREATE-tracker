import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { KPIStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/kpis
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    const where: any = {};
    if (projectId) where.projectId = projectId;

    const kpis = await prisma.projectKPI.findMany({
      where,
      orderBy: { createdAt: 'asc' },
    });

    const formatted = kpis.map(k => ({
      id: k.id,
      projectId: k.projectId,
      name: k.name,
      target: k.target,
      current: k.current,
      unit: k.unit || undefined,
      status: k.status,
      notes: k.notes || undefined,
      updatedAt: k.updatedAt.toISOString(),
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
    const { id, projectId, name, target, current, unit, status, notes } = body;

    if (!projectId || !name || !target || !current) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: projectId, name, target, current' },
        { status: 400 }
      );
    }

    const kpi = await prisma.projectKPI.create({
      data: {
        id: id || `kpi-${Date.now()}`,
        projectId,
        name: name.trim(),
        target: target.trim(),
        current: current.trim(),
        unit: unit ? unit.trim() : null,
        status: (status as KPIStatus) || KPIStatus.on_track,
        notes: notes ? notes.trim() : null,
      },
    });

    const formatted = {
      id: kpi.id,
      projectId: kpi.projectId,
      name: kpi.name,
      target: kpi.target,
      current: kpi.current,
      unit: kpi.unit || undefined,
      status: kpi.status,
      notes: kpi.notes || undefined,
      updatedAt: kpi.updatedAt.toISOString(),
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating KPI:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
