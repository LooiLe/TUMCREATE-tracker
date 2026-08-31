import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ProjectStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/projects - Retrieve projects from Supabase with memberships & lead
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') as ProjectStatus | null;
    const leadId = searchParams.get('leadId');

    const where: any = {};
    if (status) where.status = status;
    if (leadId) where.leadId = leadId;

    const projects = await prisma.project.findMany({
      where,
      include: {
        memberships: true,
        lead: true,
        milestones: true,
        kpis: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const formatted = projects.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      leadId: p.leadId,
      memberIds: p.memberships.map(m => m.userId),
      status: p.status,
      startDate: p.startDate.toISOString().split('T')[0],
      targetEndDate: p.targetEndDate ? p.targetEndDate.toISOString().split('T')[0] : undefined,
    }));

    return NextResponse.json({
      success: true,
      total: formatted.length,
      data: formatted,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

// POST /api/projects - Create a new project stream in Supabase
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, leadId, memberIds, status, startDate, targetEndDate } = body;

    if (!name || !description || !leadId) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, description, leadId' },
        { status: 400 }
      );
    }

    const projectId = id || `proj-${Date.now()}`;
    const allMemberIds: string[] = Array.isArray(memberIds) && memberIds.length > 0 
      ? Array.from(new Set([leadId, ...memberIds]))
      : [leadId];

    const project = await prisma.project.create({
      data: {
        id: projectId,
        name: name.trim(),
        description: description.trim(),
        leadId,
        status: (status as ProjectStatus) || ProjectStatus.on_track,
        startDate: startDate ? new Date(startDate) : new Date(),
        targetEndDate: targetEndDate ? new Date(targetEndDate) : null,
        memberships: {
          create: allMemberIds.map(uid => ({
            userId: uid,
            role: uid === leadId ? 'project_lead' : 'member',
          })),
        },
      },
      include: {
        memberships: true,
      },
    });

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

    return NextResponse.json({
      success: true,
      message: 'Project created successfully in Supabase',
      data: formatted,
    }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating project:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to create project' },
      { status: 500 }
    );
  }
}
