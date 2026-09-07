import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST /api/milestones/reorder
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { milestoneIds } = body;

    if (Array.isArray(milestoneIds) && milestoneIds.length > 0) {
      for (let i = 0; i < milestoneIds.length; i++) {
        const id = milestoneIds[i];
        const order = i + 1;
        await prisma.$executeRawUnsafe(
          `UPDATE "milestones" SET "display_order" = ${order}, "updated_at" = NOW() WHERE "id" = '${id.replace(/'/g, "''")}';`
        );
      }
    }

    return NextResponse.json({ success: true, message: 'Milestones reordered' });
  } catch (err: any) {
    console.error('Error reordering milestones in database:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
