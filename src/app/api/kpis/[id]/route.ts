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
    const { name, description, targetOutcome, unit, ownerId, status } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description ? description.trim() : null;
    if (targetOutcome !== undefined) data.targetOutcome = targetOutcome.trim();
    if (unit !== undefined) data.unit = unit ? unit.trim() : null;
    if (ownerId !== undefined) data.ownerId = ownerId || null;
    if (status !== undefined) data.status = status as KPIStatus;

    const updated = await prisma.kPI.update({
      where: { id },
      data,
    });

    const formatted = {
      id: updated.id,
      name: updated.name,
      description: updated.description || undefined,
      targetOutcome: updated.targetOutcome,
      unit: updated.unit || undefined,
      ownerId: updated.ownerId || undefined,
      status: updated.status,
      createdBy: updated.createdBy,
      createdAt: updated.createdAt.toISOString(),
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
    await prisma.kPI.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, message: 'KPI deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

