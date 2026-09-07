import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/calendar/events/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const {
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
    } = body;

    const data: any = {};
    if (title !== undefined) data.title = title.trim();
    if (categoryId !== undefined) data.categoryId = categoryId;
    if (startAt !== undefined) data.startAt = startAt;
    if (endAt !== undefined) data.endAt = endAt;
    if (allDay !== undefined) data.allDay = !!allDay;
    if (location !== undefined) data.location = location ? location.trim() : null;
    if (meetingUrl !== undefined) data.meetingUrl = meetingUrl ? meetingUrl.trim() : null;
    if (description !== undefined) data.description = description ? description.trim() : null;
    if (participantIds !== undefined) data.participantIds = participantIds;
    if (reminderAt !== undefined) data.reminderAt = reminderAt || null;

    const updated = await prisma.calendarEvent.update({
      where: { id },
      data,
      include: { category: true },
    });

    const formatted = {
      id: updated.id,
      title: updated.title,
      categoryId: updated.categoryId,
      category: updated.category,
      startAt: updated.startAt,
      endAt: updated.endAt,
      allDay: updated.allDay,
      location: updated.location || undefined,
      meetingUrl: updated.meetingUrl || undefined,
      description: updated.description || undefined,
      participantIds: updated.participantIds,
      reminderAt: updated.reminderAt || undefined,
      createdBy: updated.createdBy,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    console.error('Error updating calendar event:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE /api/calendar/events/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await prisma.calendarEvent.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, message: 'Calendar event deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
