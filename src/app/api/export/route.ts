import { NextRequest, NextResponse } from 'next/server';
import { dbFallback } from '@/lib/prisma';

// GET /api/export - Generate grant period report payload (JSON)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('projectId');
  const fromDate = searchParams.get('fromDate');
  const toDate = searchParams.get('toDate');

  let updates = [...dbFallback.updates];
  let projects = [...dbFallback.projects];
  let milestones = [...dbFallback.milestones];

  if (projectId && projectId !== 'all') {
    updates = updates.filter(u => u.projectId === projectId);
    projects = projects.filter(p => p.id === projectId);
    milestones = milestones.filter(m => m.projectId === projectId);
  }

  if (fromDate) {
    const fromTime = new Date(fromDate).getTime();
    updates = updates.filter(u => new Date(u.createdAt).getTime() >= fromTime);
  }

  if (toDate) {
    const toTime = new Date(toDate).getTime();
    updates = updates.filter(u => new Date(u.createdAt).getTime() <= toTime);
  }

  const exportPayload = {
    institution: 'TUMCREATE Research Centre Singapore',
    reportTitle: 'Institutional Research Activity & Deliverables Grant Report',
    generatedAt: new Date().toISOString(),
    filterCriteria: {
      projectId: projectId || 'all',
      fromDate: fromDate || 'all',
      toDate: toDate || 'all',
    },
    summaryMetrics: {
      totalProjects: projects.length,
      totalUpdates: updates.length,
      totalMilestones: milestones.length,
      activeBlockersCount: updates.filter(u => u.updateType === 'blocked' && !u.isResolved).length,
      resolvedBlockersCount: updates.filter(u => u.updateType === 'blocked' && u.isResolved).length,
      completedAchievementsCount: updates.filter(u => u.updateType === 'completed').length,
    },
    projects: projects.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      status: p.status,
      startDate: p.startDate,
      targetEndDate: p.targetEndDate,
      memberCount: p.memberIds.length,
      milestones: milestones.filter(m => m.projectId === p.id),
      updates: updates.filter(u => u.projectId === p.id),
    })),
    rawUpdates: updates
  };

  return NextResponse.json(exportPayload);
}
