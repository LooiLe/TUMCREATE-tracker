import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/documents
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const folderId = searchParams.get('folderId');

    const where: any = {};
    if (projectId) where.projectId = projectId;
    if (folderId) where.folderId = folderId;

    const documents = await prisma.document.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const formatted = documents.map(d => ({
      id: d.id,
      name: d.name,
      size: d.size,
      fileType: d.mimeType,
      fileSize: `${(d.size / (1024 * 1024)).toFixed(1)} MB`,
      mimeType: d.mimeType,
      url: d.url,
      dataUrl: d.url,
      projectId: d.projectId,
      folderId: d.folderId,
      uploadedBy: d.uploadedBy,
      tags: d.tags || [],
      description: d.description || undefined,
      uploadedAt: d.createdAt.toISOString(),
      createdAt: d.createdAt.toISOString(),
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/documents
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, size, mimeType, url, dataUrl, projectId, folderId, uploadedBy, tags, description } = body;

    if (!name || !uploadedBy) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, uploadedBy' },
        { status: 400 }
      );
    }

    const docId = id || `doc-${Date.now()}`;
    const fileUrl = url || dataUrl || `https://storage.tum-create.edu.sg/files/${docId}-${encodeURIComponent(name)}`;

    const document = await prisma.document.create({
      data: {
        id: docId,
        name: name.trim(),
        size: size || 1024,
        mimeType: mimeType || 'application/octet-stream',
        url: fileUrl,
        projectId: projectId || null,
        folderId: folderId || null,
        uploadedBy,
        tags: tags || [],
        description: description ? description.trim() : null,
      },
    });

    const formatted = {
      id: document.id,
      name: document.name,
      size: document.size,
      fileType: document.mimeType,
      fileSize: `${(document.size / (1024 * 1024)).toFixed(1)} MB`,
      mimeType: document.mimeType,
      url: document.url,
      dataUrl: document.url,
      projectId: document.projectId,
      folderId: document.folderId,
      uploadedBy: document.uploadedBy,
      tags: document.tags || [],
      description: document.description || undefined,
      uploadedAt: document.createdAt.toISOString(),
      createdAt: document.createdAt.toISOString(),
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating document:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
