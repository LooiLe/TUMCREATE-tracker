import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/folders
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    const where: any = {};
    if (projectId) where.projectId = projectId;

    const folders = await prisma.folder.findMany({
      where,
      orderBy: { createdAt: 'asc' },
    });

    const formatted = folders.map(f => ({
      id: f.id,
      name: f.name,
      projectId: f.projectId,
      parentId: f.parentId,
      createdBy: f.createdBy,
      createdAt: f.createdAt.toISOString(),
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/folders
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, projectId, parentId, createdBy } = body;

    if (!name || !createdBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, createdBy' },
        { status: 400 }
      );
    }

    const folder = await prisma.folder.create({
      data: {
        id: id || `f-${Date.now()}`,
        name: name.trim(),
        projectId: projectId || null,
        parentId: parentId || null,
        createdBy,
      },
    });

    const formatted = {
      id: folder.id,
      name: folder.name,
      projectId: folder.projectId,
      parentId: folder.parentId,
      createdBy: folder.createdBy,
      createdAt: folder.createdAt.toISOString(),
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating folder:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
