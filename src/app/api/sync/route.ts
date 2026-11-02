import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const fetchUsers = async () => {
      try {
        return await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
      } catch {
        const rows = await prisma.$queryRawUnsafe<any[]>(
          `SELECT id, name, email, role, is_administrator, availability_status, availability_note,
                  return_date, avatar_url, title, primary_working_area_id, is_resigned,
                  resigned_date, resignation_reason, contributions_summary, created_at
           FROM users ORDER BY created_at ASC`
        );
        return rows.map(r => ({
          ...r,
          isAdministrator: r.is_administrator,
          availabilityStatus: r.availability_status,
          availabilityNote: r.availability_note,
          returnDate: r.return_date,
          avatarUrl: r.avatar_url,
          primaryWorkingAreaId: r.primary_working_area_id,
          workingAreaIds: r.working_area_ids || (r.primary_working_area_id ? [r.primary_working_area_id] : ['general']),
          isResigned: r.is_resigned,
          resignedDate: r.resigned_date,
          resignationReason: r.resignation_reason,
          contributionsSummary: r.contributions_summary,
        }));
      }
    };

    const [
      dbUsers,
      dbWorkingAreas,
      dbActions,
      dbKpis,
      dbMilestones,
      dbCalendarCategories,
      dbCalendarEvents,
      dbQuestions,
      dbQuestionAnswers,
      dbNotifications,
      dbAuditLogs,
    ] = await Promise.all([
      fetchUsers(),
      prisma.workingArea.findMany({ orderBy: { displayOrder: 'asc' } }),
      prisma.actionItem.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.kPI.findMany({ orderBy: { createdAt: 'asc' } }),
      (async () => {
        try {
          const raw = await prisma.$queryRaw<any[]>`
            SELECT * FROM "milestones" ORDER BY "display_order" ASC, "created_at" ASC;
          `;
          return raw.map((m) => ({
            id: m.id,
            kpiId: m.kpi_id,
            name: m.name,
            description: m.description,
            workingAreaId: m.working_area_id,
            ownerId: m.owner_id,
            schedule: m.schedule,
            targetDate: m.target_date,
            status: m.status,
            checkpoints: m.checkpoints,
            createdBy: m.created_by,
            createdAt: new Date(m.created_at),
            updatedAt: new Date(m.updated_at),
            completedAt: m.completed_at ? new Date(m.completed_at) : null,
          }));
        } catch {
          return prisma.milestone.findMany({ orderBy: { createdAt: 'asc' } });
        }
      })(),
      prisma.calendarCategory.findMany({ orderBy: { createdAt: 'asc' } }),
      (async () => {
        try {
          const raw = await prisma.$queryRaw<any[]>`
            SELECT * FROM "events" ORDER BY "start_at" ASC;
          `;
          return raw.map((e) => ({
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
            recurrence: e.recurrence ? (typeof e.recurrence === 'string' ? JSON.parse(e.recurrence) : e.recurrence) : undefined,
            recurringEventId: e.recurring_event_id || undefined,
            originalStartTime: e.original_start_time || undefined,
            exceptionDates: Array.isArray(e.exception_dates) ? e.exception_dates : [],
            createdBy: e.created_by,
            createdAt: e.created_at instanceof Date ? e.created_at.toISOString() : String(e.created_at),
            updatedAt: e.updated_at instanceof Date ? e.updated_at.toISOString() : String(e.updated_at),
          }));
        } catch {
          return prisma.calendarEvent.findMany({ orderBy: { startAt: 'asc' } });
        }
      })(),
      prisma.question.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.questionAnswer.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.auditLog.findMany({ orderBy: { timestamp: 'desc' }, take: 100 }),
    ]);

    const todayStr = new Date().toISOString().split('T')[0];

    // Auto-expire overdue actions that are past their deadline and not yet completed
    const overdueActionIds = dbActions
      .filter((a) => a.dueDate && a.dueDate < todayStr && a.status !== 'completed' && a.status !== 'expired')
      .map((a) => a.id);

    if (overdueActionIds.length > 0) {
      await prisma.actionItem.updateMany({
        where: { id: { in: overdueActionIds } },
        data: { status: 'expired' },
      }).catch((e) => console.error('[AutoExpire Actions Error]', e));
    }

    const users = dbUsers.map((u) => {
      const isExpired = !!(u.returnDate && u.returnDate <= todayStr && u.availabilityStatus !== 'active');
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isAdministrator: u.isAdministrator,
        availabilityStatus: isExpired ? 'active' : u.availabilityStatus,
        availabilityNote: isExpired ? '' : (u.availabilityNote || ''),
        returnDate: isExpired ? undefined : (u.returnDate || undefined),
        avatarUrl: u.avatarUrl || undefined,
        title: u.title || undefined,
        primaryWorkingAreaId: u.primaryWorkingAreaId || undefined,
        workingAreaIds: u.workingAreaIds || (u.primaryWorkingAreaId ? [u.primaryWorkingAreaId] : ['general']),
        isResigned: !!u.isResigned,
        resignedDate: u.resignedDate || undefined,
        resignationReason: u.resignationReason || undefined,
        contributionsSummary: u.contributionsSummary || undefined,
      };
    });

    const workingAreas = dbWorkingAreas.map((w) => ({
      id: w.id,
      name: w.name,
      isActive: w.isActive,
      displayOrder: w.displayOrder,
      description: w.description || undefined,
      createdAt: w.createdAt.toISOString(),
      updatedAt: w.updatedAt.toISOString(),
    }));

    const actions = dbActions.map((a) => {
      const isPastDeadline = Boolean(a.dueDate && a.dueDate < todayStr && a.status !== 'completed');
      const resolvedStatus = isPastDeadline ? 'expired' : a.status;
      return {
        id: a.id,
        title: a.title,
        notes: a.notes || undefined,
        ownerId: a.ownerId,
        category: (a as any).category || 'research',
        subCategory: (a as any).subCategory || undefined,
        workingAreaId: a.workingAreaId || undefined,
        priority: a.priority,
        status: resolvedStatus,
        dueDate: a.dueDate || undefined,
        createdBy: a.createdBy,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
        completedAt: a.completedAt ? a.completedAt.toISOString() : undefined,
        completedBy: a.completedBy || undefined,
        completionComment: a.completionComment || undefined,
        completionOutput: a.completionOutput || undefined,
        checkpointId: (a as any).checkpointId || undefined,
        milestoneId: (a as any).milestoneId || undefined,
        contributionPercentage: (a as any).contributionPercentage ?? undefined,
      };
    });

    const kpis = dbKpis.map((k) => ({
      id: k.id,
      name: k.name,
      description: k.description || undefined,
      targetOutcome: k.targetOutcome,
      unit: k.unit || undefined,
      ownerId: k.ownerId || undefined,
      status: k.status,
      createdBy: k.createdBy,
      createdAt: k.createdAt.toISOString(),
      updatedAt: k.updatedAt.toISOString(),
    }));

    const milestones = dbMilestones.map((m) => ({
      id: m.id,
      kpiId: m.kpiId,
      name: m.name,
      description: m.description || undefined,
      workingAreaId: m.workingAreaId || undefined,
      ownerId: m.ownerId || undefined,
      schedule: m.schedule || undefined,
      targetDate: m.targetDate || undefined,
      status: m.status,
      checkpoints: (m as any).checkpoints ? (typeof (m as any).checkpoints === 'string' ? JSON.parse((m as any).checkpoints) : (m as any).checkpoints) : undefined,
      createdBy: m.createdBy,
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
      completedAt: m.completedAt ? m.completedAt.toISOString() : undefined,
    }));

    const calendarCategories = dbCalendarCategories.map((c) => ({
      id: c.id,
      name: c.name,
      colour: c.colour,
      isActive: c.isActive,
      createdBy: c.createdBy,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));

    const calendarEvents = dbCalendarEvents.map((e: any) => ({
      id: e.id,
      title: e.title,
      categoryId: e.categoryId,
      startAt: e.startAt,
      endAt: e.endAt,
      allDay: e.allDay,
      location: e.location || undefined,
      meetingUrl: e.meetingUrl || undefined,
      description: e.description || undefined,
      participantIds: e.participantIds || [],
      reminderAt: e.reminderAt || undefined,
      recurrence: e.recurrence,
      recurringEventId: e.recurringEventId || undefined,
      originalStartTime: e.originalStartTime || undefined,
      exceptionDates: e.exceptionDates || [],
      createdBy: e.createdBy,
      createdAt: e.createdAt instanceof Date ? e.createdAt.toISOString() : String(e.createdAt),
      updatedAt: e.updatedAt instanceof Date ? e.updatedAt.toISOString() : String(e.updatedAt),
    }));

    const questions = dbQuestions.map((q) => ({
      id: q.id,
      title: q.title,
      details: q.details,
      askerId: q.askerId,
      workingAreaId: q.workingAreaId || undefined,
      actionId: q.actionId || undefined,
      milestoneId: q.milestoneId || undefined,
      priority: q.priority,
      status: q.status,
      acceptedAnswerId: q.acceptedAnswerId || undefined,
      createdAt: q.createdAt.toISOString(),
      updatedAt: q.updatedAt.toISOString(),
      resolvedAt: q.resolvedAt ? q.resolvedAt.toISOString() : undefined,
    }));

    const questionAnswers = dbQuestionAnswers.map((qa) => ({
      id: qa.id,
      questionId: qa.questionId,
      authorId: qa.authorId,
      body: qa.body,
      isAccepted: qa.isAccepted,
      createdAt: qa.createdAt.toISOString(),
      updatedAt: qa.updatedAt.toISOString(),
    }));

    const notifications = dbNotifications.map((n) => ({
      id: n.id,
      recipientId: n.recipientId,
      type: n.type,
      title: n.title,
      body: n.body,
      targetType: n.targetType || undefined,
      targetId: n.targetId || undefined,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
      readAt: n.readAt ? n.readAt.toISOString() : undefined,
    }));

    const auditLogs = dbAuditLogs.map((l) => ({
      id: l.id,
      actorId: l.actorId || 'system',
      action: l.action,
      targetType: l.targetType as any,
      targetId: l.targetId,
      details: l.details || undefined,
      timestamp: l.timestamp.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      source: 'supabase',
      data: {
        users,
        workingAreas,
        actions,
        kpis,
        milestones,
        calendarCategories,
        calendarEvents,
        questions,
        questionAnswers,
        notifications,
        auditLogs,
      },
    });
  } catch (error: any) {
    console.error('Error fetching PRD v7 Supabase sync data:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch data from Supabase' },
      { status: 500 }
    );
  }
}

