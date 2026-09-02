import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/calendar/events
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');

    const where: any = {};
    if (categoryId) where.categoryId = categoryId;

    const events = await prisma.calendarEvent.findMany({
      where,
      orderBy: { startAt: 'asc' },
      include: {
        category: true,
      },
    });

    const formatted = events.map((e) => ({
      id: e.id,
      title: e.title,
      categoryId: e.categoryId,
      category: e.category,
      startAt: e.startAt,
      endAt: e.endAt,
      allDay: e.allDay,
      location: e.location || undefined,
      meetingUrl: e.meetingUrl || undefined,
      description: e.description || undefined,
      participantIds: e.participantIds,
      reminderAt: e.reminderAt || undefined,
      createdBy: e.createdBy,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/calendar/events
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      title,
      categoryId,
      startAt,
      endAt,
      allDay,
      location,
      meetingUrl,
      description,
      participantIds,
      reminderAt,
      createdBy,
    } = body;

    if (!title || !categoryId || !startAt || !endAt || !createdBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: title, categoryId, startAt, endAt, createdBy' },
        { status: 400 }
      );
    }

    const event = await prisma.calendarEvent.create({
      data: {
        id: id || `evt_${Date.now()}`,
        title: title.trim(),
        categoryId,
        startAt,
        endAt,
        allDay: !!allDay,
        location: location ? location.trim() : null,
        meetingUrl: meetingUrl ? meetingUrl.trim() : null,
        description: description ? description.trim() : null,
        participantIds: participantIds || [],
        reminderAt: reminderAt || null,
        createdBy,
      },
      include: {
        category: true,
      },
    });

    return NextResponse.json({ success: true, data: event }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating calendar event:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
