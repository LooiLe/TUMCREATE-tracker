import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/calendar/categories
export async function GET() {
  try {
    const categories = await prisma.calendarCategory.findMany({
      orderBy: { createdAt: 'asc' },
    });

    const formatted = categories.map((c) => ({
      id: c.id,
      name: c.name,
      colour: c.colour,
      isActive: c.isActive,
      createdBy: c.createdBy,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/calendar/categories
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, colour, createdBy } = body;

    if (!name || !colour || !createdBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, colour, createdBy' },
        { status: 400 }
      );
    }

    const category = await prisma.calendarCategory.create({
      data: {
        id: id || `cat_${Date.now()}`,
        name: name.trim(),
        colour: colour.trim(),
        isActive: true,
        createdBy,
      },
    });

    return NextResponse.json({ success: true, data: category }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating calendar category:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
