import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { QuestionPriority, QuestionStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/questions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') as QuestionStatus | null;
    const workingAreaId = searchParams.get('workingAreaId');

    const where: any = {};
    if (status) where.status = status;
    if (workingAreaId) where.workingAreaId = workingAreaId;

    const questions = await prisma.question.findMany({
      where,
      orderBy: { createdAt: 'desc' },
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

    return NextResponse.json({ success: true, data: questions });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/questions
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      title,
      details,
      askerId,
      workingAreaId,
      actionId,
      milestoneId,
      priority,
      status,
    } = body;

    if (!title || !details || !askerId) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: title, details, askerId' },
        { status: 400 }
      );
    }

    const question = await prisma.question.create({
      data: {
        id: id || `q_${Date.now()}`,
        title: title.trim(),
        details: details.trim(),
        askerId,
        workingAreaId: workingAreaId || null,
        actionId: actionId || null,
        milestoneId: milestoneId || null,
        priority: (priority as QuestionPriority) || 'medium',
        status: (status as QuestionStatus) || 'open',
      },
      include: {
        asker: { select: { id: true, name: true, email: true, role: true, avatarUrl: true } },
        answers: true,
      },
    });

    return NextResponse.json({ success: true, data: question }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating question:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
