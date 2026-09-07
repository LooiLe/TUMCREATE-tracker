import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/calendar/categories/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { name, colour, isActive } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (colour !== undefined) data.colour = colour.trim();
    if (isActive !== undefined) data.isActive = !!isActive;

    const updated = await prisma.calendarCategory.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error('Error updating calendar category:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
