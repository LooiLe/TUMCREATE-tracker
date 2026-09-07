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
      recurrence,
      recurringEventId,
      originalStartTime,
      exceptionDates,
    } = body;

    const updates: string[] = ['"updated_at" = NOW()'];
    const values: any[] = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updates.push(`"title" = $${paramIndex++}`);
      values.push(title.trim());
    }
    if (categoryId !== undefined) {
      updates.push(`"category_id" = $${paramIndex++}`);
      values.push(categoryId);
    }
    if (startAt !== undefined) {
      updates.push(`"start_at" = $${paramIndex++}`);
      values.push(startAt);
    }
    if (endAt !== undefined) {
      updates.push(`"end_at" = $${paramIndex++}`);
      values.push(endAt);
    }
    if (allDay !== undefined) {
      updates.push(`"all_day" = $${paramIndex++}`);
      values.push(!!allDay);
    }
    if (location !== undefined) {
      updates.push(`"location" = $${paramIndex++}`);
      values.push(location ? location.trim() : null);
    }
    if (meetingUrl !== undefined) {
      updates.push(`"meeting_url" = $${paramIndex++}`);
      values.push(meetingUrl ? meetingUrl.trim() : null);
    }
    if (description !== undefined) {
      updates.push(`"description" = $${paramIndex++}`);
      values.push(description ? description.trim() : null);
    }
    if (participantIds !== undefined) {
      updates.push(`"participant_ids" = $${paramIndex++}`);
      values.push(participantIds);
    }
    if (reminderAt !== undefined) {
      updates.push(`"reminder_at" = $${paramIndex++}`);
      values.push(reminderAt || null);
    }
    if (recurrence !== undefined) {
      updates.push(`"recurrence" = $${paramIndex++}`);
      values.push(recurrence ? JSON.stringify(recurrence) : null);
    }
    if (recurringEventId !== undefined) {
      updates.push(`"recurring_event_id" = $${paramIndex++}`);
      values.push(recurringEventId || null);
    }
    if (originalStartTime !== undefined) {
      updates.push(`"original_start_time" = $${paramIndex++}`);
      values.push(originalStartTime || null);
    }
    if (exceptionDates !== undefined) {
      updates.push(`"exception_dates" = $${paramIndex++}`);
      values.push(exceptionDates || []);
    }

    values.push(id);
    const sql = `UPDATE "events" SET ${updates.join(', ')} WHERE "id" = $${paramIndex} RETURNING *`;
    const updatedRows = await prisma.$queryRawUnsafe<any[]>(sql, ...values);

    if (!updatedRows || updatedRows.length === 0) {
      return NextResponse.json({ success: false, error: 'Event not found' }, { status: 404 });
    }

    const updated = updatedRows[0];
    let parsedRecurrence = undefined;
    if (updated.recurrence) {
      try {
        parsedRecurrence = typeof updated.recurrence === 'string' ? JSON.parse(updated.recurrence) : updated.recurrence;
      } catch {
        parsedRecurrence = undefined;
      }
    }

    const formatted = {
      id: updated.id,
      title: updated.title,
      categoryId: updated.category_id,
      startAt: updated.start_at,
      endAt: updated.end_at,
      allDay: Boolean(updated.all_day),
      location: updated.location || undefined,
      meetingUrl: updated.meeting_url || undefined,
      description: updated.description || undefined,
      participantIds: Array.isArray(updated.participant_ids) ? updated.participant_ids : [],
      reminderAt: updated.reminder_at || undefined,
      recurrence: parsedRecurrence,
      recurringEventId: updated.recurring_event_id || undefined,
      originalStartTime: updated.original_start_time || undefined,
      exceptionDates: Array.isArray(updated.exception_dates) ? updated.exception_dates : [],
      createdBy: updated.created_by,
      createdAt: updated.created_at instanceof Date ? updated.created_at.toISOString() : String(updated.created_at),
      updatedAt: updated.updated_at instanceof Date ? updated.updated_at.toISOString() : String(updated.updated_at),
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
