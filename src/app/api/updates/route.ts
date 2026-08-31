import { NextRequest, NextResponse } from 'next/server';
import { dbFallback } from '@/lib/prisma';
import { Update } from '@/types';

// GET /api/updates - Retrieve activity updates with optional query filters
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('projectId');
  const type = searchParams.get('type');
  const authorId = searchParams.get('authorId');
  const search = searchParams.get('search');

  let updates = [...dbFallback.updates];

  if (projectId) {
    updates = updates.filter(u => u.projectId === projectId);
  }

  if (type) {
    updates = updates.filter(u => u.updateType === type);
  }

  if (authorId) {
    updates = updates.filter(u => u.authorId === authorId);
  }

  if (search) {
    const q = search.toLowerCase();
    updates = updates.filter(u => 
      u.text.toLowerCase().includes(q) || 
      u.tags.some(t => t.toLowerCase().includes(q))
    );
  }

  // Sort latest first
  updates.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json({
    success: true,
    total: updates.length,
    data: updates
  });
}

// POST /api/updates - Publish a new research update
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { authorId, projectId, text, updateType, visibility, tags, links, restrictedUserIds } = body;

    if (!authorId || !text || !updateType) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: authorId, text, or updateType' },
        { status: 400 }
      );
    }

    const newUpdate: Update = {
      id: `up-${Date.now().toString().slice(-4)}`,
      authorId,
      projectId: projectId || null,
      text: text.trim(),
      updateType,
      visibility: visibility || 'project',
      restrictedUserIds: restrictedUserIds || [],
      tags: tags || [],
      links: links || [],
      signals: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dbFallback.updates.unshift(newUpdate);

    return NextResponse.json({
      success: true,
      message: 'Update published successfully',
      data: newUpdate
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to parse request body' },
      { status: 500 }
    );
  }
}
