import { NextRequest, NextResponse } from 'next/server';
import { dbFallback } from '@/lib/prisma';

// GET /api/export - Generate TUMCREATE Progress Workspace Export (JSON)
export async function GET(request: NextRequest) {
  const exportPayload = {
    institution: 'TUMCREATE Research Centre Singapore',
    reportTitle: 'TUMCREATE Progress Workspace Data Export',
    generatedAt: new Date().toISOString(),
    summaryMetrics: {
      totalUsers: dbFallback.users.length,
      totalWorkingAreas: dbFallback.workingAreas.length,
      totalActions: dbFallback.actions.length,
      totalKPIs: dbFallback.kpis.length,
      totalMilestones: dbFallback.milestones.length,
      completedActionsCount: dbFallback.actions.filter((a) => a.status === 'completed').length,
      blockedActionsCount: dbFallback.actions.filter((a) => a.status === 'blocked').length,
    },
    workingAreas: dbFallback.workingAreas,
    users: dbFallback.users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      availabilityStatus: u.availabilityStatus,
      availabilityNote: u.availabilityNote,
      returnDate: u.returnDate,
    })),
    actions: dbFallback.actions,
    kpis: dbFallback.kpis,
    milestones: dbFallback.milestones,
  };

  return NextResponse.json(exportPayload);
}
