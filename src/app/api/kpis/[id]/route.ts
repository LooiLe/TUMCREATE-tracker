import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { KPIStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/kpis/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { name, target, current, unit, status, notes } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (target !== undefined) data.target = target.trim();
    if (current !== undefined) data.current = current.trim();
    if (unit !== undefined) data.unit = unit ? unit.trim() : null;
    if (status !== undefined) data.status = status as KPIStatus;
    if (notes !== undefined) data.notes = notes ? notes.trim() : null;

    const updated = await prisma.projectKPI.update({
      where: { id },
      data,
    });

    const formatted = {
      id: updated.id,
      projectId: updated.projectId,
      name: updated.name,
      target: updated.target,
      current: updated.current,
      unit: updated.unit || undefined,
      status: updated.status,
      notes: updated.notes || undefined,
      updatedAt: updated.updatedAt.toISOString(),
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    console.error('Error updating KPI:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE /api/kpis/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await prisma.projectKPI.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, message: 'KPI deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
