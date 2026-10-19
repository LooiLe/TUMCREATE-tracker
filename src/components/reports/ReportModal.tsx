'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import {
  ReportConfig,
  ReportPeriodType,
  ProjectHealthStatus,
  ReportSectionsConfig,
  generateReportData,
  exportReportToWord,
  exportReportToCSV,
  exportReportToMarkdown,
} from '@/lib/report-generator';
import { PrintableReport } from './PrintableReport';
import {
  X,
  Printer,
  FileText,
  FileSpreadsheet,
  Copy,
  Check,
  Calendar,
  Layers,
  Sparkles,
  ChevronDown,
  Filter,
  Eye,
  Sliders,
} from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuarter?: string;
  initialMemberId?: string;
  initialWorkingAreaId?: string;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  initialQuarter,
  initialMemberId,
  initialWorkingAreaId,
}) => {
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
    getTimelineQuarters,
  } = useStore();

  const quarters = useMemo(() => {
    const list = getTimelineQuarters();
    return list.length > 0 ? list : ['2026-Q3', '2026-Q4', '2026-Q2', '2026-Q1'];
  }, [getTimelineQuarters]);

  const [periodType, setPeriodType] = useState<ReportPeriodType>('quarter');
  const [selectedQuarter, setSelectedQuarter] = useState<string>(
    initialQuarter || quarters[0] || '2026-Q3'
  );
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [selectedWorkingAreaId, setSelectedWorkingAreaId] = useState<string>(
    initialWorkingAreaId || 'all'
  );
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    initialMemberId || 'all'
  );
  const [executiveSummary, setExecutiveSummary] = useState<string>('');
  const [healthStatus, setHealthStatus] = useState<ProjectHealthStatus>('on_track');

  const [sections, setSections] = useState<ReportSectionsConfig>({
    summaryMetrics: true,
    workingAreaChapters: true,
    nonResearchActions: true,
    milestones: true,
    questions: true,
    events: true,
    teamDirectory: true,
  });

  const [mobileTab, setMobileTab] = useState<'config' | 'preview'>('preview');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  // Compute report data
  const reportConfig: ReportConfig = useMemo(() => {
    return {
      periodType,
      quarter: selectedQuarter,
      year: selectedYear,
      workingAreaId: selectedWorkingAreaId,
      memberId: selectedMemberId,
      executiveSummary,
      healthStatus,
      sections,
    };
  }, [
    periodType,
    selectedQuarter,
    selectedYear,
    selectedWorkingAreaId,
    selectedMemberId,
    executiveSummary,
    healthStatus,
    sections,
  ]);

  const reportData = useMemo(() => {
    return generateReportData(
      {
        users,
        workingAreas,
        actions,
        kpis,
        milestones,
        questions,
        questionAnswers,
        calendarEvents,
        calendarCategories,
      },
      reportConfig
    );
  }, [
    users,
    workingAreas,
    actions,
    kpis,
    milestones,
    questions,
    questionAnswers,
    calendarEvents,
    calendarCategories,
    reportConfig,
  ]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadWord = () => {
    exportReportToWord(reportData);
  };

  const handleDownloadCSV = () => {
    exportReportToCSV(reportData);
  };

  const handleCopyMarkdown = () => {
    const md = exportReportToMarkdown(reportData);
    navigator.clipboard.writeText(md).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const toggleSection = (key: keyof ReportSectionsConfig) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:static print:bg-transparent">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden print:border-none print:shadow-none print:max-h-none print:w-full print:rounded-none">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                  Quarterly & Annual Progress Report
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                  CREATE QUASAR Thrust 1
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Compile, preview, and export periodic research deliverables for grant and internal reviews
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Tab Toggle */}
            <div className="lg:hidden flex items-center bg-zinc-200 dark:bg-zinc-800 p-0.5 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMobileTab('config')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-all ${
                  mobileTab === 'config'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('preview')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-all ${
                  mobileTab === 'preview'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body: Left Column Controls, Right Column Live Preview */}
        <div className="flex-1 flex overflow-hidden">
          {/* Controls Column */}
          <div
            className={`w-full lg:w-96 border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto p-4 sm:p-5 space-y-5 bg-white dark:bg-zinc-900 ${
              mobileTab === 'config' ? 'block' : 'hidden lg:block'
            } print:hidden`}
          >
            {/* Period Type */}
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
                1. Reporting Period
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setPeriodType('quarter')}
                  className={`py-1.5 rounded-lg transition-all ${
                    periodType === 'quarter'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-bold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  Quarterly
                </button>
                <button
                  type="button"
                  onClick={() => setPeriodType('year')}
                  className={`py-1.5 rounded-lg transition-all ${
                    periodType === 'year'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-bold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  Annual
                </button>
                <button
                  type="button"
                  onClick={() => setPeriodType('all')}
                  className={`py-1.5 rounded-lg transition-all ${
                    periodType === 'all'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-bold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  All-Time
                </button>
              </div>

              {/* Sub-selectors */}
              {periodType === 'quarter' && (
                <div className="mt-3">
                  <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                    Select Target Quarter
                  </label>
                  <select
                    value={selectedQuarter}
                    onChange={(e) => setSelectedQuarter(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium"
                  >
                    {quarters.map((q) => (
                      <option key={q} value={q}>
                        {q} (
                        {q.includes('-Q1')
                          ? 'Jan–Mar'
                          : q.includes('-Q2')
                          ? 'Apr–Jun'
                          : q.includes('-Q3')
                          ? 'Jul–Sep'
                          : 'Oct–Dec'}
                        )
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {periodType === 'year' && (
                <div className="mt-3">
                  <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                    Select Academic / Reporting Year
                  </label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium"
                  >
                    <option value="2026">2026 Full Year</option>
                    <option value="2025">2025 Full Year</option>
                    <option value="2024">2024 Full Year</option>
                  </select>
                </div>
              )}
            </div>

            {/* Scope & Attribution Filters */}
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
                2. Scope & Contributor
              </label>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                    Working Area / Track
                  </label>
                  <select
                    value={selectedWorkingAreaId}
                    onChange={(e) => setSelectedWorkingAreaId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium"
                  >
                    <option value="all">All Working Areas (Full Project)</option>
                    {workingAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                    Researcher / Team Member
                  </label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium"
                  >
                    <option value="all">All Team Members (Consortium)</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role.replace(/_/g, ' ')})
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-zinc-400 mt-0.5 block">
                    Ideal for individual performance or internship reports
                  </span>
                </div>
              </div>
            </div>

            {/* Health Status & Custom Remarks */}
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                  3. Track Health Status
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHealthStatus('on_track')}
                    className={`px-2 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                      healthStatus === 'on_track'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-400 shadow-xs dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>On Track</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHealthStatus('minor_delay')}
                    className={`px-2 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                      healthStatus === 'minor_delay'
                        ? 'bg-amber-50 text-amber-800 border-amber-400 shadow-xs dark:bg-amber-950/40 dark:text-amber-300'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>Delay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHealthStatus('critical')}
                    className={`px-2 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                      healthStatus === 'critical'
                        ? 'bg-rose-50 text-rose-800 border-rose-400 shadow-xs dark:bg-rose-950/40 dark:text-rose-300'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>Critical</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                  4. Executive Summary & Remarks
                </label>
                <p className="text-[11px] text-zinc-400 mb-2">
                  Scientific synopsis and period highlights for PI & grant review.
                </p>
                <textarea
                  rows={3}
                  value={executiveSummary}
                  onChange={(e) => setExecutiveSummary(e.target.value)}
                  placeholder="e.g. Thrust 1 completed tape-out preparation on schedule and validated secure cryptographic accelerators..."
                  className="w-full text-xs p-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Sections Toggle */}
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                  5. Report Sections
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const allOn = Object.values(sections).every(Boolean);
                    setSections({
                      summaryMetrics: !allOn,
                      workingAreaChapters: !allOn,
                      nonResearchActions: !allOn,
                      milestones: !allOn,
                      questions: !allOn,
                      events: !allOn,
                      teamDirectory: !allOn,
                    });
                  }}
                  className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                >
                  Toggle All
                </button>
              </div>

              <div className="space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <input
                    type="checkbox"
                    checked={sections.summaryMetrics}
                    onChange={() => toggleSection('summaryMetrics')}
                    className="rounded text-blue-600"
                  />
                  <span>1. Period Accomplishment Scorecard</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <input
                    type="checkbox"
                    checked={sections.workingAreaChapters}
                    onChange={() => toggleSection('workingAreaChapters')}
                    className="rounded text-blue-600"
                  />
                  <span>2. Work-Package Chapters (T1-1 to T1-5)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <input
                    type="checkbox"
                    checked={sections.questions}
                    onChange={() => toggleSection('questions')}
                    className="rounded text-blue-600"
                  />
                  <span>3. Roadblocks & Accepted Solutions</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <input
                    type="checkbox"
                    checked={sections.nonResearchActions}
                    onChange={() => toggleSection('nonResearchActions')}
                    className="rounded text-blue-600"
                  />
                  <span>4. Operations, Seminars & Collabs</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <input
                    type="checkbox"
                    checked={sections.events}
                    onChange={() => toggleSection('events')}
                    className="rounded text-blue-600"
                  />
                  <span>5. Partner Reviews & Demonstrations</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <input
                    type="checkbox"
                    checked={sections.teamDirectory}
                    onChange={() => toggleSection('teamDirectory')}
                    className="rounded text-blue-600"
                  />
                  <span>6. Manpower & Effort Attribution</span>
                </label>
              </div>
            </div>
          </div>

          {/* Live Preview Column */}
          <div
            className={`flex-1 overflow-y-auto p-4 sm:p-6 bg-zinc-100/80 dark:bg-zinc-950/40 print:p-0 print:bg-white print:overflow-visible print:block ${
              mobileTab === 'preview' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="shadow-lg rounded-xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800 bg-white print:shadow-none print:border-none print:rounded-none print:overflow-visible">
              <PrintableReport data={reportData} sections={sections} />
            </div>
          </div>
        </div>

        {/* Footer Actions Toolbar */}
        <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              {reportData.metrics.totalActions} actions &bull; {reportData.metrics.milestones} milestones &bull; {reportData.metrics.questionsResolved} blockers
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Copy Markdown */}
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-xs"
              title="Copy formatted markdown to clipboard"
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-zinc-500" />}
              <span>{isCopied ? 'Copied Markdown!' : 'Copy Markdown'}</span>
            </button>

            {/* Download CSV */}
            <button
              type="button"
              onClick={handleDownloadCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-xs"
              title="Export complete progress ledger to CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download CSV</span>
            </button>

            {/* Download Word Document */}
            <button
              type="button"
              onClick={handleDownloadWord}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-300 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors shadow-xs"
              title="Download formatted Microsoft Word document (.doc)"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              <span>Download Word (.doc)</span>
            </button>

            {/* Print / Save PDF */}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 active:scale-98 transition-all shadow-sm"
              title="Print directly or save as vector-clean PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
