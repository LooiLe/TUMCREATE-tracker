// TUMCREATE Progress — Quarterly & Annual Report Generator Utilities
// Academic Research Fellow / Consortium Track Lead Specification
import {
  ActionItem,
  CalendarCategory,
  CalendarEvent,
  KPI,
  Milestone,
  Question,
  QuestionAnswer,
  User,
  WorkingArea,
} from '@/types';

export type ReportPeriodType = 'quarter' | 'year' | 'all';
export type ProjectHealthStatus = 'on_track' | 'minor_delay' | 'critical';

export interface ReportSectionsConfig {
  summaryMetrics: boolean;
  workingAreaChapters: boolean; // Structured by Work-Package / Working Area T1-1 to T1-5
  nonResearchActions: boolean; // Operations, seminars, institutional collabs
  milestones: boolean; // Formal grant deliverables reached
  questions: boolean; // Technical challenges & accepted solutions
  teamDirectory: boolean; // Manpower & author attribution
}

export interface ReportConfig {
  periodType: ReportPeriodType;
  quarter: string; // e.g. '2026-Q3'
  year: string; // e.g. '2026'
  workingAreaId: string; // 'all' or specific area ID
  memberId: string; // 'all' or specific user ID
  executiveSummary: string;
  healthStatus: ProjectHealthStatus;
  sections: ReportSectionsConfig;
}



export interface WorkingAreaChapter {
  id: string;
  name: string;
  kpis: Array<{
    id: string;
    name: string;
    targetOutcome: string;
    status: string;
    percentage: number;
    completedCheckpoints: number;
    totalCheckpoints: number;
  }>;
  milestonesAchieved: Array<{
    id: string;
    name: string;
    kpiName: string;
    ownerName: string;
    completedAt: string;
    checkpointsSummary: string;
  }>;
  completedActions: Array<{
    id: string;
    title: string;
    ownerName: string;
    completedAt: string;
    priority: string;
    completionComment?: string;
    completionOutput?: string;
    notes?: string;
    checkpointId?: string;
    checkpointName?: string;
    milestoneId?: string;
    milestoneName?: string;
    contributionPercentage?: number;
  }>;
}


export interface ReportData {
  title: string;
  periodLabel: string;
  generatedAt: string;
  executiveSummary: string;
  healthStatus: ProjectHealthStatus;
  workingAreaFilterLabel: string;
  memberFilterLabel: string;
  metrics: {
    totalActions: number;
    researchActions: number;
    nonResearchActions: number;
    milestones: number;
    questionsResolved: number;
  };
  workingAreaChapters: WorkingAreaChapter[];
  nonResearchActions: Array<{
    id: string;
    title: string;
    subCategory: string;
    ownerName: string;
    completedAt: string;
    priority: string;
    completionComment?: string;
    completionOutput?: string;
    notes?: string;
  }>;
  milestonesAchieved: Array<{
    id: string;
    name: string;
    kpiName: string;
    workingAreaName: string;
    ownerName: string;
    completedAt: string;
    checkpointsSummary: string;
  }>;
  resolvedQuestions: Array<{
    id: string;
    title: string;
    askerName: string;
    workingAreaName: string;
    resolvedAt: string;
    solution?: string;
  }>;
  teamContributors: Array<{
    user: User;
    completedActionsCount: number;
    milestonesOwnedCount: number;
  }>;
}

export function getQuarterFromDateStr(dateStr?: string): string {
  if (!dateStr) return '2026-Q3';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '2026-Q3';
    const year = d.getFullYear();
    const month = d.getMonth();
    const q = Math.floor(month / 3) + 1;
    return `${year}-Q${q}`;
  } catch {
    return '2026-Q3';
  }
}

export function formatQuarterDisplay(q: string): string {
  if (q === 'all') return 'All Quarters';
  const match = q.match(/^(\d{4})-Q([1-4])$/);
  if (!match) return q;
  return `Q${match[2]} ${match[1]}`;
}




export function generateReportData(
  storeData: {
    users: User[];
    workingAreas: WorkingArea[];
    actions: ActionItem[];
    kpis: KPI[];
    milestones: Milestone[];
    questions: Question[];
    questionAnswers: QuestionAnswer[];
    calendarEvents: CalendarEvent[];
    calendarCategories: CalendarCategory[];
  },
  config: ReportConfig
): ReportData {
  const {
    users,
    workingAreas,
    actions,
    kpis,
    milestones,
    questions,
    questionAnswers,
    calendarEvents,
    calendarCategories,
  } = storeData;

  const userMap = new Map(users.map((u) => [u.id, u.name]));
  const areaMap = new Map(workingAreas.map((w) => [w.id, w.name]));
  const categoryMap = new Map(calendarCategories.map((c) => [c.id, c.name]));
  const kpiMap = new Map(kpis.map((k) => [k.id, k.name]));

  // Date filter helper
  const matchesDate = (dateStr?: string | null): boolean => {
    if (!dateStr) return false;
    if (config.periodType === 'all') return true;
    if (config.periodType === 'quarter') {
      return getQuarterFromDateStr(dateStr) === config.quarter;
    }
    if (config.periodType === 'year') {
      try {
        const d = new Date(dateStr);
        return d.getFullYear().toString() === config.year;
      } catch {
        return false;
      }
    }
    return true;
  };

  // Working area filter helper
  const matchesArea = (areaId?: string | null): boolean => {
    if (config.workingAreaId === 'all') return true;
    return areaId === config.workingAreaId;
  };

  // Member filter helper
  const matchesMember = (userId?: string | null, extraUserIds?: string[]): boolean => {
    if (config.memberId === 'all') return true;
    if (userId === config.memberId) return true;
    if (extraUserIds && extraUserIds.includes(config.memberId)) return true;
    return false;
  };

  // 1. Filter Completed Actions
  const completedActions = actions.filter((a) => {
    if (a.status !== 'completed' || !a.completedAt) return false;
    if (!matchesDate(a.completedAt)) return false;
    if (a.category !== 'non_research' && !matchesArea(a.workingAreaId)) return false;
    if (!matchesMember(a.ownerId, a.completedBy ? [a.completedBy] : undefined)) return false;
    return true;
  });

  const getMilestoneCheckpoints = (m: Milestone): Array<{ id: string; name: string }> => {
    if (!m.checkpoints) return [];
    if (Array.isArray(m.checkpoints)) return m.checkpoints;
    if (typeof m.checkpoints === 'string') {
      try {
        const parsed = JSON.parse(m.checkpoints);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  const researchActionsList = completedActions
    .filter((a) => a.category !== 'non_research')
    .map((a) => {
      let checkpointName: string | undefined;
      let milestoneName: string | undefined;
      let parentMilestoneId = a.milestoneId;

      if (a.checkpointId) {
        let parentMs = parentMilestoneId ? milestones.find((m) => m.id === parentMilestoneId) : undefined;
        if (!parentMs) {
          parentMs = milestones.find((m) =>
            getMilestoneCheckpoints(m).some((cp) => cp.id === a.checkpointId)
          );
        }
        if (parentMs) {
          parentMilestoneId = parentMs.id;
          milestoneName = parentMs.name;
          const cpObj = getMilestoneCheckpoints(parentMs).find((cp) => cp.id === a.checkpointId);
          checkpointName = cpObj?.name;
        }
      } else if (parentMilestoneId) {
        const parentMs = milestones.find((m) => m.id === parentMilestoneId);
        milestoneName = parentMs?.name;
      }

      return {
        id: a.id,
        title: a.title,
        workingAreaId: a.workingAreaId || 'general',
        workingAreaName: a.workingAreaId ? areaMap.get(a.workingAreaId) || a.workingAreaId : 'General',
        ownerName: userMap.get(a.ownerId) || a.ownerId,
        completedAt: a.completedAt ? a.completedAt.split('T')[0] : '',
        priority: a.priority.toUpperCase(),
        completionComment: a.completionComment,
        completionOutput: a.completionOutput,
        notes: a.notes,
        checkpointId: a.checkpointId,
        checkpointName,
        milestoneId: parentMilestoneId,
        milestoneName,
        contributionPercentage: a.contributionPercentage ?? undefined,
      };
    })
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  const nonResearchActionsList = completedActions
    .filter((a) => a.category === 'non_research')
    .map((a) => ({
      id: a.id,
      title: a.title,
      subCategory: a.subCategory || 'General',
      ownerName: userMap.get(a.ownerId) || a.ownerId,
      completedAt: a.completedAt ? a.completedAt.split('T')[0] : '',
      priority: a.priority.toUpperCase(),
      completionComment: a.completionComment,
      completionOutput: a.completionOutput,
      notes: a.notes,
    }))
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));



  // 3. Filter Completed Milestones
  const completedMilestones = milestones.filter((m) => {
    if (m.status !== 'completed' && !m.completedAt) return false;
    const date = m.completedAt || m.updatedAt;
    if (!matchesDate(date)) return false;
    if (!matchesArea(m.workingAreaId)) return false;
    if (!matchesMember(m.ownerId)) return false;
    return true;
  });

  const milestonesAchievedList = completedMilestones.map((m) => {
    let cpsText = 'None';
    if (m.checkpoints) {
      if (typeof m.checkpoints === 'string') {
        try {
          const parsed = JSON.parse(m.checkpoints);
          cpsText = Array.isArray(parsed) ? `${parsed.length} checkpoints` : m.checkpoints;
        } catch {
          cpsText = m.checkpoints;
        }
      } else if (Array.isArray(m.checkpoints)) {
        const total = m.checkpoints.length;
        const done = m.checkpoints.filter((c: any) => c.isCompleted).length;
        cpsText = `${done}/${total} checkpoints completed`;
      }
    }
    return {
      id: m.id,
      name: m.name,
      workingAreaId: m.workingAreaId,
      kpiName: kpiMap.get(m.kpiId) || 'KPI',
      workingAreaName: m.workingAreaId ? areaMap.get(m.workingAreaId) || m.workingAreaId : 'Research',
      ownerName: m.ownerId ? userMap.get(m.ownerId) || m.ownerId : 'Unassigned',
      completedAt: (m.completedAt || m.updatedAt || '').split('T')[0],
      checkpointsSummary: cpsText,
    };
  });

  // 4. Build Work-Package Chapters (Working Area Chapters T1-1 to T1-5)
  const relevantAreas = workingAreas.filter((w) => matchesArea(w.id));
  const workingAreaChapters: WorkingAreaChapter[] = relevantAreas.map((area) => {
    const areaMilestones = milestones.filter((m) => m.workingAreaId === area.id);
    const areaKpis = kpis.filter((k) => areaMilestones.some((m) => m.kpiId === k.id) || (k as any).workingAreaId === area.id);

    const kpiRollups = areaKpis.map((kpi) => {
      const linkedMs = milestones.filter((m) => m.kpiId === kpi.id);
      let totalCps = 0;
      let completedCps = 0;

      linkedMs.forEach((m) => {
        if (Array.isArray(m.checkpoints)) {
          totalCps += m.checkpoints.length;
          completedCps += m.checkpoints.filter((c) => c.isCompleted).length;
        } else if (m.status === 'completed') {
          totalCps += 1;
          completedCps += 1;
        } else {
          totalCps += 1;
        }
      });

      const percentage = totalCps > 0 ? Math.round((completedCps / totalCps) * 100) : 0;
      return {
        id: kpi.id,
        name: kpi.name,
        targetOutcome: kpi.targetOutcome,
        status: kpi.status,
        percentage,
        completedCheckpoints: completedCps,
        totalCheckpoints: totalCps,
      };
    });

    const areaAchievedMilestones = milestonesAchievedList.filter((m) => m.workingAreaId === area.id);
    const areaActions = researchActionsList.filter((a) => a.workingAreaId === area.id);

    return {
      id: area.id,
      name: area.name,
      kpis: kpiRollups,
      milestonesAchieved: areaAchievedMilestones,
      completedActions: areaActions,
    };
  });

  // 5. Filter Resolved Questions / Blockers
  const resolvedQuestionsList = questions
    .filter((q) => {
      if (q.status !== 'resolved') return false;
      const date = q.resolvedAt || q.updatedAt;
      if (!matchesDate(date)) return false;
      if (!matchesArea(q.workingAreaId)) return false;
      if (!matchesMember(q.askerId)) return false;
      return true;
    })
    .map((q) => {
      const acceptedAns = questionAnswers.find(
        (ans) => ans.id === q.acceptedAnswerId || (ans.questionId === q.id && ans.isAccepted)
      );
      return {
        id: q.id,
        title: q.title,
        askerName: userMap.get(q.askerId) || q.askerId,
        workingAreaName: q.workingAreaId ? areaMap.get(q.workingAreaId) || q.workingAreaId : 'General',
        resolvedAt: (q.resolvedAt || q.updatedAt || '').split('T')[0],
        solution: acceptedAns ? acceptedAns.body : undefined,
      };
    });

  // 6. Team Contributor Attribution
  const teamContributors = users
    .filter((u) => {
      if (config.memberId !== 'all') return u.id === config.memberId;
      return true;
    })
    .map((u) => {
      const userDoneActions = completedActions.filter((a) => a.ownerId === u.id || a.completedBy === u.id);
      const userMilestones = completedMilestones.filter((m) => m.ownerId === u.id);
      return {
        user: u,
        completedActionsCount: userDoneActions.length,
        milestonesOwnedCount: userMilestones.length,
      };
    })
    .filter((tc) => tc.completedActionsCount > 0 || tc.milestonesOwnedCount > 0 || config.memberId !== 'all');

  // Title and Period Label
  let periodLabel = '';
  if (config.periodType === 'quarter') {
    periodLabel = formatQuarterDisplay(config.quarter);
  } else if (config.periodType === 'year') {
    periodLabel = `Annual Progress Report ${config.year}`;
  } else {
    periodLabel = 'Consortium Milestone Dossier (All-Time)';
  }

  const workingAreaFilterLabel =
    config.workingAreaId === 'all'
      ? 'All Working Areas (Full Project)'
      : areaMap.get(config.workingAreaId) || config.workingAreaId;

  const memberFilterLabel =
    config.memberId === 'all'
      ? 'All Team Members'
      : userMap.get(config.memberId) || config.memberId;

  return {
    title: `TUMCREATE Progress Report — ${periodLabel}`,
    periodLabel,
    generatedAt: new Date().toISOString(),
    executiveSummary: config.executiveSummary,
    healthStatus: config.healthStatus,
    workingAreaFilterLabel,
    memberFilterLabel,
    metrics: {
      totalActions: completedActions.length,
      researchActions: researchActionsList.length,
      nonResearchActions: nonResearchActionsList.length,
      milestones: milestonesAchievedList.length,
      questionsResolved: resolvedQuestionsList.length,
    },
    workingAreaChapters,
    nonResearchActions: nonResearchActionsList,
    milestonesAchieved: milestonesAchievedList,
    resolvedQuestions: resolvedQuestionsList,
    teamContributors,
  };
}

// -------------------------------------------------------------
// Word (.doc) Exporter — Academic Research Fellow Format
// -------------------------------------------------------------
export function exportReportToWord(data: ReportData, filename?: string) {
  const fileToDownload = filename || `${data.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.doc`;

  // Dynamically compute sequential section numbers so there are never skipped numbers
  let secIdx = 0;
  const numScorecard = ++secIdx;
  const numChapters = data.workingAreaChapters.length > 0 ? ++secIdx : null;
  const numQuestions = data.resolvedQuestions.length > 0 ? ++secIdx : null;
  const numNonResearch = data.nonResearchActions.length > 0 ? ++secIdx : null;
  const numTeam = data.teamContributors.length > 0 ? ++secIdx : null;

  const healthBadgeColor =
    data.healthStatus === 'on_track' ? '#10B981' : data.healthStatus === 'minor_delay' ? '#F59E0B' : '#EF4444';
  const healthBadgeText =
    data.healthStatus === 'on_track'
      ? 'ON TRACK 🟢'
      : data.healthStatus === 'minor_delay'
      ? 'MINOR DELAY 🟡'
      : 'CRITICAL ROADBLOCK 🔴';

  const htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${data.title}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        body {
          font-family: 'Calibri', 'Arial', sans-serif;
          font-size: 11pt;
          line-height: 1.35;
          color: #27272A;
          margin: 1in;
        }
        h1 {
          font-size: 20pt;
          font-weight: bold;
          color: #1E3A8A; /* TUMCREATE Navy */
          margin-bottom: 2pt;
          margin-top: 0;
        }
        .subtitle {
          font-size: 13pt;
          color: #2563EB;
          font-weight: bold;
          margin-bottom: 12pt;
        }
        h2 {
          font-size: 13.5pt;
          font-weight: bold;
          color: #1E3A8A;
          border-bottom: 2pt solid #2563EB;
          padding-bottom: 2pt;
          margin-top: 18pt;
          margin-bottom: 6pt;
          page-break-after: avoid;
        }
        h3 {
          font-size: 11.5pt;
          font-weight: bold;
          color: #0F172A;
          margin-top: 12pt;
          margin-bottom: 4pt;
          page-break-after: avoid;
        }
        table.meta-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 14pt;
          font-size: 9.5pt;
        }
        table.meta-table td {
          padding: 4pt 6pt;
          border: 1px solid #CBD5E1;
        }
        table.meta-table td.header-col {
          background-color: #F1F5F9;
          font-weight: bold;
          color: #1E3A8A;
          width: 25%;
        }
        .health-badge {
          display: inline-block;
          padding: 3pt 8pt;
          font-size: 9pt;
          font-weight: bold;
          color: #FFFFFF;
          background-color: ${healthBadgeColor};
          border-radius: 3pt;
        }
        .summary-box {
          background-color: #F8FAFC;
          border-left: 4pt solid #2563EB;
          padding: 8pt 10pt;
          margin-bottom: 14pt;
          font-size: 10pt;
        }
        .metric-cards {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 14pt;
        }
        .metric-cards td {
          background-color: #F8FAFC;
          border: 1px solid #CBD5E1;
          padding: 6pt 8pt;
          text-align: center;
          width: 20%;
        }
        .metric-val {
          font-size: 16pt;
          font-weight: bold;
          color: #1E3A8A;
          display: block;
        }
        .metric-lbl {
          font-size: 8pt;
          color: #475569;
          text-transform: uppercase;
          font-weight: bold;
        }
        table.data-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 12pt;
          font-size: 9.5pt;
        }
        table.data-table th {
          background-color: #1E3A8A;
          color: #FFFFFF;
          font-weight: bold;
          padding: 5pt 6pt;
          text-align: left;
          border: 1px solid #1E3A8A;
        }
        table.data-table td {
          padding: 5pt 6pt;
          border: 1px solid #E2E8F0;
          vertical-align: top;
        }
        table.data-table tr:nth-child(even) {
          background-color: #F8FAFC;
        }
        .badge {
          display: inline-block;
          padding: 1.5pt 4pt;
          font-size: 8pt;
          font-weight: bold;
          border-radius: 2pt;
          background-color: #E2E8F0;
          color: #334155;
        }
        .footer-note {
          margin-top: 24pt;
          border-top: 1px solid #E2E8F0;
          padding-top: 6pt;
          font-size: 8pt;
          color: #94A3B8;
          text-align: right;
        }
      </style>
    </head>
    <body>
      <h1>${data.title}</h1>
      <div class="subtitle">CREATE QUASAR Thrust 1 — Quantum-Safe & Secure Autonomous Systems</div>

      <table class="meta-table">
        <tr>
          <td class="header-col">Host Organization</td>
          <td>TUMCREATE Ltd. Singapore &bull; Technical University of Munich (TUM)</td>
          <td class="header-col">Consortium Status</td>
          <td><span class="health-badge">${healthBadgeText}</span></td>
        </tr>
        <tr>
          <td class="header-col">Reporting Period</td>
          <td><strong>${data.periodLabel}</strong></td>
          <td class="header-col">Compilation Date</td>
          <td>${new Date(data.generatedAt).toLocaleDateString()}</td>
        </tr>
        <tr>
          <td class="header-col">Scope / Work Package</td>
          <td>${data.workingAreaFilterLabel}</td>
          <td class="header-col">Attributed Member</td>
          <td>${data.memberFilterLabel}</td>
        </tr>
      </table>

      ${
        data.executiveSummary
          ? `
        <div class="summary-box">
          <strong style="color: #1E3A8A;">Executive Summary & Scientific Highlights:</strong><br/>
          ${data.executiveSummary.replace(/\n/g, '<br/>')}
        </div>
      `
          : ''
      }

      <h2>${numScorecard}. Key Metric Scorecard</h2>
      <table class="metric-cards">
        <tr>
          <td>
            <span class="metric-val">${data.metrics.totalActions}</span>
            <span class="metric-lbl">Total Actions Done</span>
          </td>
          <td>
            <span class="metric-val">${data.metrics.researchActions}</span>
            <span class="metric-lbl">Research Track</span>
          </td>
          <td>
            <span class="metric-val">${data.metrics.milestones}</span>
            <span class="metric-lbl">Milestones Reached</span>
          </td>
          <td>
            <span class="metric-val">${data.metrics.questionsResolved}</span>
            <span class="metric-lbl">Blockers Solved</span>
          </td>
        </tr>
      </table>

      <h2>${numChapters}. Progress by Work Package & Research Track</h2>
      ${data.workingAreaChapters
        .map(
          (chapter) => `
        <h3>${chapter.name}</h3>
        ${
          chapter.kpis.length > 0
            ? `
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 35%;">KPI / Strategic Objective</th>
                <th style="width: 35%;">Target Outcome</th>
                <th style="width: 15%;">Progress</th>
                <th style="width: 15%;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${chapter.kpis
                .map(
                  (k) => `
                <tr>
                  <td><strong>${k.name}</strong></td>
                  <td>${k.targetOutcome}</td>
                  <td><strong>${k.percentage}%</strong> <span style="font-size: 8pt; color: #64748B;">(${k.completedCheckpoints}/${k.totalCheckpoints})</span></td>
                  <td><span class="badge">${k.status.replace(/_/g, ' ').toUpperCase()}</span></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        `
            : ''
        }

        ${
          chapter.completedActions.length > 0
            ? `
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 32%;">Action Deliverable</th>
                <th style="width: 18%;">Lead Researcher</th>
                <th style="width: 12%;">Completed</th>
                <th style="width: 38%;">Scientific Findings & Remarks</th>
              </tr>
            </thead>
            <tbody>
              ${chapter.completedActions
                .map(
                  (a) => `
                <tr>
                  <td>
                    <strong>${a.title}</strong>
                    ${
                      a.checkpointName
                        ? `
                      <div style="margin-top: 3pt; font-size: 8pt; color: #5B21B6;">
                        <span style="background-color: #F3E8FF; padding: 1.5pt 4pt; border-radius: 2pt; font-weight: bold; border: 1px solid #E9D5FF;">
                          🎯 ${a.milestoneName ? `${a.milestoneName} &rsaquo; ` : ''}${a.checkpointName}${
                            a.contributionPercentage !== undefined && a.contributionPercentage !== null
                              ? ` (${a.contributionPercentage}% contribution)`
                              : ''
                          }
                        </span>
                      </div>
                    `
                        : ''
                    }
                  </td>
                  <td>${a.ownerName}</td>
                  <td>${a.completedAt}</td>
                  <td>
                    ${a.completionComment ? `<em>"${a.completionComment}"</em>` : '<span style="color: #94A3B8;">Completed as planned</span>'}
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        `
            : '<p style="font-size: 9pt; color: #94A3B8; margin-bottom: 8pt;">No individual research actions completed in this period.</p>'
        }
      `
        )
        .join('')}



      ${
        data.resolvedQuestions.length > 0
          ? `
        <h2>${numQuestions}. Technical Roadblocks, Mitigations & Accepted Solutions</h2>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 32%;">Challenge / Roadblock</th>
              <th style="width: 18%;">Work Package</th>
              <th style="width: 15%;">Raised By</th>
              <th style="width: 35%;">Accepted Scientific Solution</th>
            </tr>
          </thead>
          <tbody>
            ${data.resolvedQuestions
              .map(
                (q) => `
              <tr>
                <td><strong>${q.title}</strong></td>
                <td>${q.workingAreaName}</td>
                <td>${q.askerName}</td>
                <td>${q.solution ? `<em>${q.solution}</em>` : '<span style="color: #10B981;">Resolved in discussion</span>'}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `
          : ''
      }

      ${
        data.nonResearchActions.length > 0
          ? `
        <h2>${numNonResearch}. Operational & Non-Research Activities</h2>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 35%;">Activity</th>
              <th style="width: 15%;">Category</th>
              <th style="width: 15%;">Responsible</th>
              <th style="width: 12%;">Date</th>
              <th style="width: 23%;">Details</th>
            </tr>
          </thead>
          <tbody>
            ${data.nonResearchActions
              .map(
                (act) => `
              <tr>
                <td><strong>${act.title}</strong></td>
                <td><span class="badge">${act.subCategory}</span></td>
                <td>${act.ownerName}</td>
                <td>${act.completedAt}</td>
                <td>${act.completionComment || act.notes || 'Logged'}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `
          : ''
      }

      ${
        data.teamContributors.length > 0
          ? `
        <h2>${numTeam}. Manpower & Team Attribution Ledger</h2>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 30%;">Researcher Name</th>
              <th style="width: 25%;">Role & Title</th>
              <th style="width: 25%;">Email</th>
              <th style="width: 20%;">Actions Logged</th>
            </tr>
          </thead>
          <tbody>
            ${data.teamContributors
              .map(
                (tc) => `
              <tr>
                <td><strong>${tc.user.name}</strong></td>
                <td>${tc.user.title || tc.user.role.replace(/_/g, ' ')}</td>
                <td>${tc.user.email}</td>
                <td><strong>${tc.completedActionsCount}</strong> deliverables</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `
          : ''
      }

      <div class="footer-note">
        TUMCREATE Progress Platform &bull; CREATE QUASAR Thrust 1
      </div>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], {
    type: 'application/msword',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileToDownload;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// -------------------------------------------------------------
// Markdown Exporter — Academic Research Fellow Format
// -------------------------------------------------------------
export function exportReportToMarkdown(data: ReportData): string {
  let mdSecIdx = 0;
  const mdNumScorecard = ++mdSecIdx;
  const mdNumChapters = data.workingAreaChapters.length > 0 ? ++mdSecIdx : null;
  const mdNumQuestions = data.resolvedQuestions.length > 0 ? ++mdSecIdx : null;

  let md = `# ${data.title}\n\n`;
  md += `**Project:** CREATE QUASAR Thrust 1 (Quantum-Safe & Secure Autonomous Systems)  \n`;
  md += `**Host Organization:** TUMCREATE Ltd. Singapore &bull; Technical University of Munich  \n`;
  md += `**Reporting Period:** ${data.periodLabel}  \n`;
  md += `**Scope:** ${data.workingAreaFilterLabel} | **Member:** ${data.memberFilterLabel}  \n`;
  md += `**Status:** ${data.healthStatus.toUpperCase().replace(/_/g, ' ')}  \n`;
  md += `**Generated:** ${new Date(data.generatedAt).toLocaleString()}  \n\n`;
  md += `---\n\n`;

  if (data.executiveSummary) {
    md += `## Executive Summary & Scientific Highlights\n\n`;
    md += `> ${data.executiveSummary.replace(/\n/g, '\n> ')}\n\n`;
  }

  md += `## ${mdNumScorecard}. Key Metric Scorecard\n\n`;
  md += `| Metric | Count |\n|---|---|\n`;
  md += `| Total Actions Completed | **${data.metrics.totalActions}** |\n`;
  md += `| Research Track Deliverables | **${data.metrics.researchActions}** |\n`;
  md += `| Milestones Reached | **${data.metrics.milestones}** |\n`;
  md += `| Technical Blockers Solved | **${data.metrics.questionsResolved}** |\n\n`;

  if (data.workingAreaChapters.length > 0) {
    md += `## ${mdNumChapters}. Progress by Work Package & Research Track\n\n`;
    data.workingAreaChapters.forEach((chapter) => {
      md += `### ${chapter.name}\n\n`;
      if (chapter.kpis.length > 0) {
        md += `| KPI Strategic Objective | Target Outcome | Progress | Status |\n|---|---|---|---|\n`;
        chapter.kpis.forEach((k) => {
          md += `| **${k.name}** | ${k.targetOutcome} | ${k.percentage}% (${k.completedCheckpoints}/${k.totalCheckpoints}) | ${k.status.toUpperCase()} |\n`;
        });
        md += `\n`;
      }

      if (chapter.completedActions.length > 0) {
        md += `| Deliverable | Lead | Date | Findings & Output |\n|---|---|---|---|\n`;
        chapter.completedActions.forEach((a) => {
          const note = a.completionComment ? `*${a.completionComment}*` : 'Completed as planned';
          const cpTag = a.checkpointName
            ? `<br/>*🎯 ${a.milestoneName ? `${a.milestoneName} › ` : ''}${a.checkpointName}${
                a.contributionPercentage !== undefined && a.contributionPercentage !== null
                  ? ` (${a.contributionPercentage}%)`
                  : ''
              }*`
            : '';
          md += `| **${a.title}**${cpTag} | ${a.ownerName} | ${a.completedAt} | ${note} |\n`;
        });
        md += `\n`;
      }
    });
  }



  if (data.resolvedQuestions.length > 0) {
    md += `## ${mdNumQuestions}. Technical Roadblocks & Accepted Solutions\n\n`;
    md += `| Roadblock / Problem | Work Package | Raised By | Accepted Solution |\n|---|---|---|---|\n`;
    data.resolvedQuestions.forEach((q) => {
      md += `| **${q.title}** | ${q.workingAreaName} | ${q.askerName} | ${q.solution || 'Resolved'} |\n`;
    });
    md += `\n`;
  }

  return md;
}

// -------------------------------------------------------------
// CSV Exporter — Academic Research Fellow Format
// -------------------------------------------------------------
export function exportReportToCSV(data: ReportData, filename?: string) {
  const fileToDownload = filename || `${data.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;

  const headers = [
    'Section',
    'Work Package / Category',
    'Deliverable / Title',
    'Linked Milestone',
    'Linked Checkpoint',
    'Contribution %',
    'Lead Researcher',
    'Completion Date',
    'Priority / Health',
    'Scientific Findings / Solution',
  ];

  const escapeCSV = (str?: string | null) => {
    if (!str) return '""';
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows: string[][] = [];

  // Work package actions
  data.workingAreaChapters.forEach((chapter) => {
    chapter.completedActions.forEach((a) => {
      rows.push([
        'Work Package Actions',
        chapter.name,
        a.title,
        a.milestoneName || '',
        a.checkpointName || '',
        a.contributionPercentage !== undefined && a.contributionPercentage !== null ? `${a.contributionPercentage}%` : '',
        a.ownerName,
        a.completedAt,
        a.priority,
        a.completionComment || a.notes || 'Completed',
      ]);
    });
  });

  // Non-Research Actions
  data.nonResearchActions.forEach((a) => {
    rows.push([
      'Operations & Collabs',
      a.subCategory,
      a.title,
      '-',
      '-',
      '-',
      a.ownerName,
      a.completedAt,
      a.priority,
      a.completionComment || a.notes || 'Logged',
    ]);
  });

  // Blockers
  data.resolvedQuestions.forEach((q) => {
    rows.push([
      'Technical Blockers',
      q.workingAreaName,
      q.title,
      '-',
      '-',
      '-',
      q.askerName,
      q.resolvedAt,
      'RESOLVED',
      q.solution || '',
    ]);
  });

  const csvContent =
    [headers.map(escapeCSV).join(',')]
      .concat(rows.map((r) => r.map(escapeCSV).join(',')))
      .join('\r\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileToDownload;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
