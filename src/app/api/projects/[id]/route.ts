import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ProjectStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/projects/[id]
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        memberships: true,
        lead: true,
        milestones: true,
        kpis: true,
        documents: true,
      },
    });

    if (!project) {
      return NextResponse.json({ success: false, error: 'Project not found' }, { status: 404 });
    }

    const formatted = {
      id: project.id,
      name: project.name,
      description: project.description,
      leadId: project.leadId,
      memberIds: project.memberships.map(m => m.userId),
      status: project.status,
      startDate: project.startDate.toISOString().split('T')[0],
      targetEndDate: project.targetEndDate ? project.targetEndDate.toISOString().split('T')[0] : undefined,
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PATCH /api/projects/[id] - Update project details, status, or member roster
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { name, description, leadId, memberIds, status, startDate, targetEndDate } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description.trim();
    if (leadId !== undefined) data.leadId = leadId;
    if (status !== undefined) data.status = status as ProjectStatus;
    if (startDate !== undefined) data.startDate = new Date(startDate);
    if (targetEndDate !== undefined) data.targetEndDate = targetEndDate ? new Date(targetEndDate) : null;

    // If memberIds are provided, update memberships
    if (Array.isArray(memberIds)) {
      await prisma.projectMembership.deleteMany({
        where: { projectId: id },
      });

      const effectiveLeadId = leadId || (await prisma.project.findUnique({ where: { id } }))?.leadId;
      const allMembers = Array.from(new Set([...(effectiveLeadId ? [effectiveLeadId] : []), ...memberIds]));

      await prisma.projectMembership.createMany({
        data: allMembers.map(uid => ({
          userId: uid,
          projectId: id,
          role: uid === effectiveLeadId ? 'project_lead' : 'member',
        })),
      });
    }

    const updated = await prisma.project.update({
      where: { id },
      data,
      include: {
        memberships: true,
      },
    });

    const formatted = {
      id: updated.id,
      name: updated.name,
      description: updated.description,
      leadId: updated.leadId,
      memberIds: updated.memberships.map(m => m.userId),
      status: updated.status,
      startDate: updated.startDate.toISOString().split('T')[0],
      targetEndDate: updated.targetEndDate ? updated.targetEndDate.toISOString().split('T')[0] : undefined,
    };

    return NextResponse.json({
      success: true,
      message: 'Project updated in Supabase',
      data: formatted,
    });
  } catch (err: any) {
    console.error('Error updating project:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE /api/projects/[id]
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await prisma.project.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, message: 'Project deleted from Supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
