import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { QuestionPriority, QuestionStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// PATCH /api/questions/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { title, details, priority, status, acceptedAnswerId } = body;

    const data: any = {};
    if (title !== undefined) data.title = title.trim();
    if (details !== undefined) data.details = details.trim();
    if (priority !== undefined) data.priority = priority as QuestionPriority;
    if (acceptedAnswerId !== undefined) data.acceptedAnswerId = acceptedAnswerId || null;

    if (status !== undefined) {
      data.status = status as QuestionStatus;
      if (status === 'resolved') {
        data.resolvedAt = new Date();
      } else {
        data.resolvedAt = null;
      }
    }

    const updated = await prisma.question.update({
      where: { id },
      data,
      include: {
        asker: { select: { id: true, name: true, email: true, role: true, avatarUrl: true } },
        answers: {
          include: {
            author: { select: { id: true, name: true, email: true, role: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error('Error updating question:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE /api/questions/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await prisma.question.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, message: 'Question deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
