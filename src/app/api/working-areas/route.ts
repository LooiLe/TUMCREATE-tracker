import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/working-areas
export async function GET() {
  try {
    const areas = await prisma.workingArea.findMany({
      orderBy: { displayOrder: 'asc' },
    });

    const formatted = areas.map((w) => ({
      id: w.id,
      name: w.name,
      isActive: w.isActive,
      displayOrder: w.displayOrder,
      description: w.description || undefined,
      createdAt: w.createdAt.toISOString(),
      updatedAt: w.updatedAt.toISOString(),
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/working-areas
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, displayOrder } = body;

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Missing required field: name' },
        { status: 400 }
      );
    }

    const count = await prisma.workingArea.count();

    const area = await prisma.workingArea.create({
      data: {
        id: id || `wa_${Date.now()}`,
        name: name.trim(),
        description: description ? description.trim() : null,
        displayOrder: displayOrder !== undefined ? displayOrder : count + 1,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, data: area }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating working area:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
