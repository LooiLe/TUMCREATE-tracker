import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [
      dbUsers,
      dbProjects,
      dbMemberships,
      dbMilestones,
      dbKpis,
      dbFolders,
      dbDocuments,
      dbUpdates,
      dbAuditLogs,
    ] = await Promise.all([
      prisma.user.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.project.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.projectMembership.findMany(),
      prisma.milestone.findMany({ orderBy: { targetDate: 'asc' } }),
      prisma.projectKPI.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.folder.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.document.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.update.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          signals: { orderBy: { createdAt: 'asc' } },
          audience: true,
          documents: true,
        },
      }),
      prisma.auditLog.findMany({ orderBy: { timestamp: 'desc' }, take: 100 }),
    ]);

    // Build project memberships map
    const projectMembersMap = new Map<string, string[]>();
    dbMemberships.forEach(m => {
      const list = projectMembersMap.get(m.projectId) || [];
      list.push(m.userId);
      projectMembersMap.set(m.projectId, list);
    });

    const projects = dbProjects.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      leadId: p.leadId,
      memberIds: projectMembersMap.get(p.id) || [p.leadId],
      status: p.status,
      startDate: p.startDate.toISOString().split('T')[0],
      targetEndDate: p.targetEndDate ? p.targetEndDate.toISOString().split('T')[0] : undefined,
    }));

    const users = dbUsers.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      institutionalId: u.institutionalId,
      avatarUrl: u.avatarUrl || undefined,
      role: u.role,
      title: u.title || undefined,
      location: u.location || undefined,
      bio: u.bio || undefined,
      skills: u.skills || [],
    }));

    const milestones = dbMilestones.map(m => ({
      id: m.id,
      projectId: m.projectId,
      name: m.name,
      targetDate: m.targetDate.toISOString().split('T')[0],
      status: m.status,
      description: m.description || undefined,
    }));

    const kpis = dbKpis.map(k => ({
      id: k.id,
      projectId: k.projectId,
      name: k.name,
      target: k.target,
      current: k.current,
      unit: k.unit || undefined,
      status: k.status,
      notes: k.notes || undefined,
      updatedAt: k.updatedAt.toISOString(),
    }));

    const folders = dbFolders.map(f => ({
      id: f.id,
      name: f.name,
      projectId: f.projectId,
      parentId: f.parentId,
      createdBy: f.createdBy,
      createdAt: f.createdAt.toISOString(),
    }));

    const documents = dbDocuments.map(d => ({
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

    const updates = dbUpdates.map(u => ({
      id: u.id,
      authorId: u.authorId,
      projectId: u.projectId,
      text: u.text,
      updateType: u.updateType,
      visibility: u.visibility,
      restrictedUserIds: u.audience.map(a => a.userId),
      tags: u.tags || [],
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

    const auditLogs = dbAuditLogs.map(l => ({
      id: l.id,
      actorId: l.actorId,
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
        projects,
        milestones,
        kpis,
        folders,
        documents,
        updates,
        auditLogs,
      },
    });
  } catch (error: any) {
    console.error('Error fetching Supabase sync data:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch data from Supabase' },
      { status: 500 }
    );
  }
}
