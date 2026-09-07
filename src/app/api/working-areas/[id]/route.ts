import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/working-areas/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { name, description, isActive, displayOrder } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description ? description.trim() : null;
    if (isActive !== undefined) data.isActive = !!isActive;
    if (displayOrder !== undefined) data.displayOrder = displayOrder;

    const updated = await prisma.workingArea.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error('Error updating working area:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
