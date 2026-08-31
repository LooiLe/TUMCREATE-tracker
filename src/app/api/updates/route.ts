import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UpdateType, VisibilityLevel } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/updates - Retrieve activity updates from Supabase with signals and audience
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const type = searchParams.get('type') as UpdateType | null;
    const authorId = searchParams.get('authorId');
    const search = searchParams.get('search');

    const where: any = {};
    if (projectId) where.projectId = projectId;
    if (type) where.updateType = type;
    if (authorId) where.authorId = authorId;
    if (search) {
      where.OR = [
        { text: { contains: search, mode: 'insensitive' } },
        { tags: { has: search.toLowerCase() } },
      ];
    }

    const updates = await prisma.update.findMany({
      where,
      include: {
        author: true,
        project: true,
        signals: {
          include: { user: true },
          orderBy: { createdAt: 'asc' },
        },
        audience: true,
        documents: true,
        resolvedBy: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = updates.map(u => ({
      id: u.id,
      authorId: u.authorId,
      projectId: u.projectId,
      text: u.text,
      updateType: u.updateType,
      visibility: u.visibility,
      restrictedUserIds: u.audience.map(a => a.userId),
      tags: u.tags,
      links: (u.links as any[]) || [],
      documentIds: u.documents.map(d => d.documentId),
      isResolved: u.isResolved,
      resolvedAt: u.resolvedAt ? u.resolvedAt.toISOString() : undefined,
      resolvedBy: u.resolvedById || undefined,
      resolutionNote: u.resolutionNote || undefined,
      signals: u.signals.map(s => ({
        id: s.id,
        updateId: s.updateId,
        userId: s.userId,
        type: s.type,
        note: s.note || undefined,
        createdAt: s.createdAt.toISOString(),
      })),
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      total: formatted.length,
      data: formatted,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to retrieve updates' },
      { status: 500 }
    );
  }
}

// POST /api/updates - Publish a new research update in Supabase
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, authorId, projectId, text, updateType, visibility, tags, links, restrictedUserIds, documentIds } = body;

    if (!authorId || !text || !updateType) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: authorId, text, or updateType' },
        { status: 400 }
      );
    }

    const updateId = id || `upd-${Date.now()}`;

    const update = await prisma.update.create({
      data: {
        id: updateId,
        authorId,
        projectId: projectId || null,
        text: text.trim(),
        updateType: updateType as UpdateType,
        visibility: (visibility as VisibilityLevel) || VisibilityLevel.project,
        tags: tags || [],
        links: links || [],
        audience: restrictedUserIds && restrictedUserIds.length > 0 ? {
          create: restrictedUserIds.map((uid: string) => ({
            userId: uid,
          })),
        } : undefined,
        documents: documentIds && documentIds.length > 0 ? {
          create: documentIds.map((docId: string) => ({
            documentId: docId,
          })),
        } : undefined,
      },
      include: {
        signals: true,
        audience: true,
        documents: true,
      },
    });

    const formatted = {
      id: update.id,
      authorId: update.authorId,
      projectId: update.projectId,
      text: update.text,
      updateType: update.updateType,
      visibility: update.visibility,
      restrictedUserIds: update.audience.map(a => a.userId),
      tags: update.tags,
      links: (update.links as any[]) || [],
      documentIds: update.documents.map(d => d.documentId),
      isResolved: update.isResolved,
      resolvedAt: update.resolvedAt ? update.resolvedAt.toISOString() : undefined,
      resolvedBy: update.resolvedById || undefined,
      resolutionNote: update.resolutionNote || undefined,
      signals: [],
      createdAt: update.createdAt.toISOString(),
      updatedAt: update.updatedAt.toISOString(),
    };

    return NextResponse.json({
      success: true,
      message: 'Update published successfully in Supabase',
      data: formatted,
    }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating update:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to publish update' },
      { status: 500 }
    );
  }
}
