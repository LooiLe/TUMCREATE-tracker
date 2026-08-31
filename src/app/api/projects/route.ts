import { NextRequest, NextResponse } from 'next/server';
import { dbFallback } from '@/lib/prisma';
import { Project } from '@/types';

// GET /api/projects - Retrieve research initiatives & project roster
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const leadId = searchParams.get('leadId');

  let projects = [...dbFallback.projects];

  if (status) {
    projects = projects.filter(p => p.status === status);
  }

  if (leadId) {
    projects = projects.filter(p => p.leadId === leadId);
  }

  return NextResponse.json({
    success: true,
    total: projects.length,
    data: projects
  });
}

// POST /api/projects - Create a new research project stream
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, leadId, memberIds, status, startDate, targetEndDate } = body;

    if (!name || !description || !leadId) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, description, leadId' },
        { status: 400 }
      );
    }

    const newProject: Project = {
      id: `proj-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      description: description.trim(),
      leadId,
      memberIds: memberIds || [leadId],
      status: status || 'on_track',
      startDate: startDate || new Date().toISOString().split('T')[0],
      targetEndDate: targetEndDate || undefined,
    };

    dbFallback.projects.push(newProject);

    return NextResponse.json({
      success: true,
      message: 'Project created successfully',
      data: newProject
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to process request' },
      { status: 500 }
    );
  }
}
