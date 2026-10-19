'use client';

import React from 'react';
import { ReportData, ReportSectionsConfig } from '@/lib/report-generator';
import {
  CheckSquare,
  Target,
  HelpCircle,
  Calendar,
  Layers,
  FlaskConical,
  Users,
  Code2,
  FileText,
  Clock,
} from 'lucide-react';

interface PrintableReportProps {
  data: ReportData;
  sections: ReportSectionsConfig;
}

export const PrintableReport: React.FC<PrintableReportProps> = ({ data, sections }) => {
  const healthBadgeConfig = {
    on_track: {
      label: 'ON TRACK',
      bgClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      dotColor: 'bg-emerald-500',
    },
    minor_delay: {
      label: 'MINOR DELAY',
      bgClass: 'bg-amber-100 text-amber-800 border-amber-300',
      dotColor: 'bg-amber-500',
    },
    critical: {
      label: 'CRITICAL ROADBLOCK',
      bgClass: 'bg-rose-100 text-rose-800 border-rose-300',
      dotColor: 'bg-rose-500',
    },
  }[data.healthStatus] || {
    label: 'ON TRACK',
    bgClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dotColor: 'bg-emerald-500',
  };

  // Dynamically compute sequential section numbers so there are never skipped numbers
  let currentSecNum = 0;
  const numSummary = sections.summaryMetrics ? ++currentSecNum : null;
  const numChapters = sections.workingAreaChapters && data.workingAreaChapters.length > 0 ? ++currentSecNum : null;
  const numQuestions = sections.questions && data.resolvedQuestions.length > 0 ? ++currentSecNum : null;
  const numNonResearch = sections.nonResearchActions && data.nonResearchActions.length > 0 ? ++currentSecNum : null;
  const numTeam = sections.teamDirectory && data.teamContributors.length > 0 ? ++currentSecNum : null;

  return (
    <div
      id="printable-report"
      className="bg-white text-zinc-900 font-sans p-6 sm:p-10 max-w-5xl mx-auto print:p-0 print:max-w-none print:w-full"
    >
      {/* 1. Formal Academic Document Header */}
      <div className="border-b-2 border-blue-600 pb-5 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase bg-blue-100 text-blue-900 rounded">
                Consortium Progress Report
              </span>
              <span className="text-xs font-bold text-zinc-700">
                CREATE QUASAR Thrust 1
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${healthBadgeConfig.bgClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${healthBadgeConfig.dotColor}`} />
                <span>{healthBadgeConfig.label}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-900 tracking-tight">
              {data.title}
            </h1>
            <p className="text-xs font-medium text-zinc-600 mt-1">
              TUMCREATE Ltd. Singapore &bull; Technical University of Munich (TUM) Research Centre
            </p>
          </div>

          <div className="text-right text-xs text-zinc-500 space-y-0.5 print:text-right shrink-0">
            <div>
              <span className="font-semibold text-zinc-700">Period:</span> {data.periodLabel}
            </div>
            <div>
              <span className="font-semibold text-zinc-700">Scope:</span> {data.workingAreaFilterLabel}
            </div>
            {data.memberFilterLabel !== 'All Team Members' && (
              <div>
                <span className="font-semibold text-zinc-700">Member:</span> {data.memberFilterLabel}
              </div>
            )}
            <div>
              <span className="font-semibold text-zinc-700">Date:</span>{' '}
              {new Date(data.generatedAt).toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Executive Summary & Scientific Highlights */}
      {data.executiveSummary && (
        <div className="mb-6 bg-blue-50/70 border-l-4 border-blue-600 p-4 rounded-r-lg break-inside-avoid">
          <h2 className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
            Executive Summary & Scientific Highlights
          </h2>
          <p className="text-xs sm:text-sm text-zinc-700 whitespace-pre-line leading-relaxed">
            {data.executiveSummary}
          </p>
        </div>
      )}

      {/* 3. Key Quantifiable Metrics Scorecard */}
      {sections.summaryMetrics && (
        <div className="mb-8 break-inside-avoid">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-zinc-600" />
            {numSummary}. Period Accomplishment Scorecard
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-center">
              <div className="text-2xl font-black text-blue-900">{data.metrics.totalActions}</div>
              <div className="text-[10px] font-bold text-zinc-600 uppercase mt-0.5">Actions Done</div>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-center">
              <div className="text-2xl font-black text-indigo-700">{data.metrics.researchActions}</div>
              <div className="text-[10px] font-bold text-zinc-600 uppercase mt-0.5">Research</div>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-center">
              <div className="text-2xl font-black text-amber-700">{data.metrics.milestones}</div>
              <div className="text-[10px] font-bold text-zinc-600 uppercase mt-0.5">Milestones</div>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-center">
              <div className="text-2xl font-black text-purple-700">{data.metrics.questionsResolved}</div>
              <div className="text-[10px] font-bold text-zinc-600 uppercase mt-0.5">Blockers Solved</div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Progress Organized by Work Package / Working Area Chapters */}
      {sections.workingAreaChapters && data.workingAreaChapters.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-bold text-zinc-900 border-b border-zinc-200 pb-2 mb-5 flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-blue-600" />
            {numChapters}. Scientific Progress by Work Package & Research Track
          </h2>

          <div className="space-y-6">
            {data.workingAreaChapters.map((chapter) => (
              <div
                key={chapter.id}
                className="border border-zinc-200 rounded-xl p-4 sm:p-5 bg-zinc-50/40 break-inside-avoid"
              >
                {/* Chapter Title */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-3 pb-2 border-b border-zinc-200">
                  <h3 className="text-xs sm:text-sm font-bold text-blue-900 uppercase tracking-wide">
                    {chapter.name}
                  </h3>
                  <span className="text-[11px] text-zinc-500 font-medium">
                    {chapter.completedActions.length} actions &bull; {chapter.milestonesAchieved.length} milestones
                  </span>
                </div>

                {/* KPI Objective Rollup */}
                {chapter.kpis.length > 0 && (
                  <div className="mb-4">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="text-zinc-500 font-semibold text-[11px]">
                          <th className="py-1 pr-3">Strategic KPI Objective</th>
                          <th className="py-1 px-3">Target Outcome</th>
                          <th className="py-1 px-3 text-center">Checkpoints</th>
                          <th className="py-1 pl-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {chapter.kpis.map((kpi) => (
                          <tr key={kpi.id}>
                            <td className="py-2 pr-3 font-semibold text-zinc-900">{kpi.name}</td>
                            <td className="py-2 px-3 text-zinc-600">{kpi.targetOutcome}</td>
                            <td className="py-2 px-3 text-center">
                              <span className="font-bold text-blue-700">{kpi.percentage}%</span>
                              <span className="text-[10px] text-zinc-500 ml-1">
                                ({kpi.completedCheckpoints}/{kpi.totalCheckpoints})
                              </span>
                            </td>
                            <td className="py-2 pl-3 text-right">
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-200 text-zinc-800 uppercase">
                                {kpi.status.replace(/_/g, ' ')}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Completed Technical Actions for this Chapter */}
                {chapter.completedActions.length > 0 ? (
                  <div className="overflow-x-auto print:overflow-visible print:w-full">
                    <table className="w-full text-xs text-left divide-y divide-zinc-200 print:table-auto">
                      <thead className="bg-zinc-100/80 text-zinc-700 font-bold">
                        <tr>
                          <th className="py-2 px-2.5">Deliverable / Action</th>
                          <th className="py-2 px-2.5">Lead Researcher</th>
                          <th className="py-2 px-2.5">Date</th>
                          <th className="py-2 px-2.5">Scientific Findings & Remarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 bg-white">
                        {chapter.completedActions.map((act) => (
                          <tr key={act.id}>
                            <td className="py-2.5 px-2.5">
                              <div className="font-semibold text-zinc-900">{act.title}</div>
                              {act.checkpointName && (
                                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-800 border border-purple-200 print:border-purple-300">
                                    <Target className="w-2.5 h-2.5 text-purple-600 print:text-purple-800 shrink-0" />
                                    <span className="truncate max-w-[280px]">
                                      {act.milestoneName ? `${act.milestoneName} › ` : ''}
                                      {act.checkpointName}
                                    </span>
                                    {act.contributionPercentage !== undefined && act.contributionPercentage !== null && (
                                      <span className="font-bold text-purple-900 shrink-0 ml-0.5">
                                        ({act.contributionPercentage}%)
                                      </span>
                                    )}
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-2.5 text-zinc-600 whitespace-nowrap">{act.ownerName}</td>
                            <td className="py-2.5 px-2.5 text-zinc-500 whitespace-nowrap">{act.completedAt}</td>
                            <td className="py-2.5 px-2.5">
                              {act.completionComment ? (
                                <p className="text-zinc-700 italic">{act.completionComment}</p>
                              ) : (
                                <span className="text-zinc-400">Completed as planned</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400 italic">No individual technical actions completed in this period.</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}



      {/* 6. Technical Roadblocks, Mitigations & Accepted Solutions */}
      {sections.questions && data.resolvedQuestions.length > 0 && (
        <div className="mb-8 break-inside-avoid">
          <h2 className="text-sm font-bold text-zinc-900 border-b border-zinc-200 pb-2 mb-4 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-purple-600" />
            {numQuestions}. Technical Roadblocks, Mitigations & Accepted Solutions ({data.resolvedQuestions.length})
          </h2>
          <div className="overflow-x-auto print:overflow-visible print:w-full border border-zinc-200 rounded-xl print:border-none print:rounded-none">
            <table className="w-full text-xs text-left divide-y divide-zinc-200 print:table-auto">
              <thead className="bg-zinc-100 text-zinc-700 font-bold">
                <tr>
                  <th className="py-2.5 px-3">Challenge / Roadblock Description</th>
                  <th className="py-2.5 px-3">Work Package</th>
                  <th className="py-2.5 px-3">Raised By</th>
                  <th className="py-2.5 px-3">Resolved Date</th>
                  <th className="py-2.5 px-3">Accepted Scientific Solution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white">
                {data.resolvedQuestions.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2.5 px-3 font-semibold text-zinc-900">{q.title}</td>
                    <td className="py-2.5 px-3 text-zinc-600 whitespace-nowrap">{q.workingAreaName}</td>
                    <td className="py-2.5 px-3 text-zinc-600 whitespace-nowrap">{q.askerName}</td>
                    <td className="py-2.5 px-3 text-zinc-500 whitespace-nowrap">{q.resolvedAt}</td>
                    <td className="py-2.5 px-3 text-zinc-700">
                      {q.solution ? (
                        <span className="italic">{q.solution}</span>
                      ) : (
                        <span className="text-emerald-700 font-medium">Resolved by consortium working group</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. Operational & Non-Research Activities */}
      {sections.nonResearchActions && data.nonResearchActions.length > 0 && (
        <div className="mb-8 break-inside-avoid">
          <h2 className="text-sm font-bold text-zinc-900 border-b border-zinc-200 pb-2 mb-4 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-emerald-600" />
            {numNonResearch}. Operational Support, Seminars & Collaborations ({data.nonResearchActions.length})
          </h2>
          <div className="overflow-x-auto print:overflow-visible print:w-full border border-zinc-200 rounded-xl print:border-none print:rounded-none">
            <table className="w-full text-xs text-left divide-y divide-zinc-200 print:table-auto">
              <thead className="bg-zinc-100 text-zinc-700 font-bold">
                <tr>
                  <th className="py-2.5 px-3">Activity</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Lead Member</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Notes & Outputs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white">
                {data.nonResearchActions.map((act) => (
                  <tr key={act.id}>
                    <td className="py-2.5 px-3 font-semibold text-zinc-900">{act.title}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {act.subCategory}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-600 whitespace-nowrap">{act.ownerName}</td>
                    <td className="py-2.5 px-3 text-zinc-500 whitespace-nowrap">{act.completedAt}</td>
                    <td className="py-2.5 px-3 text-zinc-700">{act.completionComment || act.notes || 'Logged'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. Manpower & Team Attribution */}
      {sections.teamDirectory && data.teamContributors.length > 0 && (
        <div className="mb-8 break-inside-avoid">
          <h2 className="text-sm font-bold text-zinc-900 border-b border-zinc-200 pb-2 mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            {numTeam}. Manpower & Research Effort Attribution Roster
          </h2>
          <div className="overflow-x-auto print:overflow-visible print:w-full border border-zinc-200 rounded-xl print:border-none print:rounded-none">
            <table className="w-full text-xs text-left divide-y divide-zinc-200 print:table-auto">
              <thead className="bg-zinc-100 text-zinc-700 font-bold">
                <tr>
                  <th className="py-2.5 px-3">Researcher</th>
                  <th className="py-2.5 px-3">Role / Appointment</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3 text-right">Deliverables Logged</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white">
                {data.teamContributors.map((tc) => (
                  <tr key={tc.user.id}>
                    <td className="py-2.5 px-3 font-semibold text-zinc-900">{tc.user.name}</td>
                    <td className="py-2.5 px-3 text-zinc-600">
                      {tc.user.title || tc.user.role.replace(/_/g, ' ')}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-500">{tc.user.email}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                      {tc.completedActionsCount} completed
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-zinc-200 pt-4 mt-8 text-center text-[10px] text-zinc-400">
        TUMCREATE Progress Platform &bull; CREATE QUASAR Thrust 1
      </div>
    </div>
  );
};
