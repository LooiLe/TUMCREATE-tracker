import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// DELETE /api/folders/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    // Set folderId to null for any documents in this folder
    await prisma.document.updateMany({
      where: { folderId: id },
      data: { folderId: null },
    });

    await prisma.folder.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Folder deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
