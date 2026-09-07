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

    // Fetch using raw query to reliably include new recurrence columns
    const rawEvents = await prisma.$queryRaw<any[]>`
      SELECT * FROM "events" 
      ${categoryId ? prisma.$queryRaw`WHERE "category_id" = ${categoryId}` : prisma.$queryRaw``}
      ORDER BY "start_at" ASC;
    `;

    const formatted = rawEvents.map((e) => {
      let parsedRecurrence = undefined;
      if (e.recurrence) {
        try {
          parsedRecurrence = typeof e.recurrence === 'string' ? JSON.parse(e.recurrence) : e.recurrence;
        } catch {
          parsedRecurrence = undefined;
        }
      }

      return {
        id: e.id,
        title: e.title,
        categoryId: e.category_id,
        startAt: e.start_at,
        endAt: e.end_at,
        allDay: Boolean(e.all_day),
        location: e.location || undefined,
        meetingUrl: e.meeting_url || undefined,
        description: e.description || undefined,
        participantIds: Array.isArray(e.participant_ids) ? e.participant_ids : [],
        reminderAt: e.reminder_at || undefined,
        recurrence: parsedRecurrence,
        recurringEventId: e.recurring_event_id || undefined,
        originalStartTime: e.original_start_time || undefined,
        exceptionDates: Array.isArray(e.exception_dates) ? e.exception_dates : [],
        createdBy: e.created_by,
        createdAt: e.created_at instanceof Date ? e.created_at.toISOString() : String(e.created_at),
        updatedAt: e.updated_at instanceof Date ? e.updated_at.toISOString() : String(e.updated_at),
      };
    });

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
      recurrence,
      recurringEventId,
      originalStartTime,
      exceptionDates,
      createdBy,
    } = body;

    if (!title || !categoryId || !startAt || !endAt || !createdBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: title, categoryId, startAt, endAt, createdBy' },
        { status: 400 }
      );
    }

    const eventId = id || `evt_${Date.now()}`;
    const recurrenceStr = recurrence ? JSON.stringify(recurrence) : null;
    const loc = location ? location.trim() : null;
    const url = meetingUrl ? meetingUrl.trim() : null;
    const desc = description ? description.trim() : null;
    const pIds = participantIds || [];
    const rAt = reminderAt || null;
    const rId = recurringEventId || null;
    const origStart = originalStartTime || null;
    const excDates = exceptionDates || [];

    await prisma.$executeRawUnsafe(
      `INSERT INTO "events" (
        "id", "title", "category_id", "start_at", "end_at", "all_day", 
        "location", "meeting_url", "description", "participant_ids", 
        "reminder_at", "recurrence", "recurring_event_id", "original_start_time", 
        "exception_dates", "created_by", "created_at", "updated_at"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW())`,
      eventId,
      title.trim(),
      categoryId,
      startAt,
      endAt,
      !!allDay,
      loc,
      url,
      desc,
      pIds,
      rAt,
      recurrenceStr,
      rId,
      origStart,
      excDates,
      createdBy
    );

    const createdEvent = {
      id: eventId,
      title: title.trim(),
      categoryId,
      startAt,
      endAt,
      allDay: !!allDay,
      location: loc || undefined,
      meetingUrl: url || undefined,
      description: desc || undefined,
      participantIds: pIds,
      reminderAt: rAt || undefined,
      recurrence,
      recurringEventId: rId || undefined,
      originalStartTime: origStart || undefined,
      exceptionDates: excDates,
      createdBy,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ success: true, data: createdEvent }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating calendar event:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
