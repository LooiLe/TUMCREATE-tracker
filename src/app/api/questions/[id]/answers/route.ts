import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// POST /api/questions/[id]/answers
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id: questionId } = await context.params;
    const body = await request.json();
    const { id, authorId, body: textBody, isAccepted } = body;

    if (!authorId || !textBody) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: authorId, body' },
        { status: 400 }
      );
    }

    const answer = await prisma.questionAnswer.create({
      data: {
        id: id || `ans_${Date.now()}`,
        questionId,
        authorId,
        body: textBody.trim(),
        isAccepted: !!isAccepted,
      },
      include: {
        author: { select: { id: true, name: true, email: true, role: true, avatarUrl: true } },
      },
    });

    // Also update question status to answered if it was open
    await prisma.question.update({
      where: { id: questionId },
      data: { status: 'answered', updatedAt: new Date() },
    }).catch(() => {});

    return NextResponse.json({ success: true, data: answer }, { status: 201 });
  } catch (err: any) {
    console.error('Error adding answer:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
