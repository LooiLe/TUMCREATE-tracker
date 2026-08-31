'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { 
  FileSpreadsheet, 
  FileJson, 
  FileText, 
  Download, 
  Copy, 
  Check, 
  Calendar, 
  FolderKanban, 
  Sparkles, 
  X, 
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReportModal({ isOpen, onClose }: ReportModalProps) {
  const { projects, updates, milestones, users, visibleUpdates, exportUpdatesCSV, exportSummaryJSON } = useStore();

  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [dateRangePreset, setDateRangePreset] = useState<'30' | '90' | '180' | 'all'>('90');
  const [reportFormat, setReportFormat] = useState<'markdown' | 'json' | 'csv'>('markdown');
  const [copied, setCopied] = useState(false);

  const [incSummary, setIncSummary] = useState(true);
  const [incMilestones, setIncMilestones] = useState(true);
  const [incBlockers, setIncBlockers] = useState(true);
  const [incDecisions, setIncDecisions] = useState(true);

  if (!isOpen) return null;

  // Filter updates by project & date
  const filteredData = useMemo(() => {
    let filtered = [...visibleUpdates];

    if (selectedProjectId !== 'all') {
      filtered = filtered.filter(u => u.projectId === selectedProjectId);
    }

    if (dateRangePreset !== 'all') {
      const cutoff = Date.now() - parseInt(dateRangePreset) * 24 * 60 * 60 * 1000;
      filtered = filtered.filter(u => new Date(u.createdAt).getTime() >= cutoff);
    }

    const filteredProjects = selectedProjectId === 'all' 
      ? projects 
      : projects.filter(p => p.id === selectedProjectId);

    const filteredMilestones = selectedProjectId === 'all'
      ? milestones
      : milestones.filter(m => m.projectId === selectedProjectId);

    return {
      updates: filtered,
      projects: filteredProjects,
      milestones: filteredMilestones
    };
  }, [visibleUpdates, projects, milestones, selectedProjectId, dateRangePreset]);

  // Generate Executive Markdown Grant Report
  const generatedMarkdown = useMemo(() => {
    const periodLabel = dateRangePreset === 'all' ? 'All Inception to Date' : `Last ${dateRangePreset} Days`;
    const projectName = selectedProjectId === 'all' ? 'All Active TUMCREATE Initiatives' : projects.find(p => p.id === selectedProjectId)?.name || 'Selected Project';
    const usersMap = new Map(users.map(u => [u.id, u]));

    let md = `# TUMCREATE RESEARCH PROGRESS & GRANT DELIVERABLES REPORT\n`;
    md += `**Scope:** ${projectName}\n`;
    md += `**Reporting Window:** ${periodLabel}\n`;
    md += `**Generated Date:** ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}\n`;
    md += `**Data Classification:** TUMCREATE Institutional Internal\n\n`;
    md += `---\n\n`;

    if (incSummary) {
      md += `## 1. Executive Summary & Health Overview\n\n`;
      md += `| Metric | Count |\n`;
      md += `|---|---|\n`;
      md += `| Active Projects in Scope | ${filteredData.projects.length} |\n`;
      md += `| Total Research Updates Recorded | ${filteredData.updates.length} |\n`;
      md += `| Deliverable Milestones | ${filteredData.milestones.length} |\n`;
      md += `| Active Blockers | ${filteredData.updates.filter(u => u.updateType === 'blocked' && !u.isResolved).length} |\n`;
      md += `| Resolved Technical Blockers | ${filteredData.updates.filter(u => u.updateType === 'blocked' && u.isResolved).length} |\n`;
      md += `| Completed Deliverables & Milestones | ${filteredData.updates.filter(u => u.updateType === 'completed').length} |\n\n`;
    }

    if (incMilestones) {
      md += `## 2. Deliverable Milestones Status\n\n`;
      if (filteredData.milestones.length === 0) {
        md += `*No milestones recorded for selected scope.*\n\n`;
      } else {
        filteredData.milestones.forEach(m => {
          const proj = projects.find(p => p.id === m.projectId);
          const icon = m.status === 'completed' ? '✅' : m.status === 'in_progress' ? '🔄' : m.status === 'delayed' ? '⚠️' : '⏳';
          md += `- ${icon} **${m.name}** (${proj?.name || 'Project'})\n`;
          md += `  - Target Date: ${m.targetDate} | Status: **${m.status.toUpperCase()}**\n`;
          if (m.description) md += `  - Details: ${m.description}\n`;
        });
        md += `\n`;
      }
    }

    if (incBlockers) {
      md += `## 3. Technical Blockers & Resolution Log\n\n`;
      const activeB = filteredData.updates.filter(u => u.updateType === 'blocked' && !u.isResolved);
      const resolvedB = filteredData.updates.filter(u => u.updateType === 'blocked' && u.isResolved);

      md += `### Active Blockers (Requiring Attention)\n`;
      if (activeB.length === 0) {
        md += `*No outstanding active blockers.*\n\n`;
      } else {
        activeB.forEach(u => {
          const author = usersMap.get(u.authorId);
          md += `- 🚨 **${author?.name || 'Author'}**: ${u.text}\n`;
        });
        md += `\n`;
      }

      md += `### Resolved Blockers\n`;
      if (resolvedB.length === 0) {
        md += `*No resolved blockers recorded in this window.*\n\n`;
      } else {
        resolvedB.forEach(u => {
          const author = usersMap.get(u.authorId);
          const resolver = u.resolvedBy ? usersMap.get(u.resolvedBy) : null;
          md += `- ✅ **${author?.name || 'Author'}**: ${u.text}\n`;
          if (u.resolutionNote) {
            md += `  - *Resolution*: ${u.resolutionNote} (by ${resolver?.name || 'Lead'})\n`;
          }
        });
        md += `\n`;
      }
    }

    if (incDecisions) {
      md += `## 4. Key Architectural & Research Decisions\n\n`;
      const decisions = filteredData.updates.filter(u => u.updateType === 'decision');
      if (decisions.length === 0) {
        md += `*No major decisions logged during this period.*\n\n`;
      } else {
        decisions.forEach(d => {
          const author = usersMap.get(d.authorId);
          md += `- ⚖️ **${author?.name || 'Author'}**: ${d.text}\n`;
          if (d.tags.length > 0) md += `  - Tags: \`${d.tags.join(', ')}\`\n`;
        });
        md += `\n`;
      }
    }

    md += `---\n*Report generated automatically by TUMCREATE Progress.*`;
    return md;
  }, [filteredData, projects, users, selectedProjectId, dateRangePreset, incSummary, incMilestones, incBlockers, incDecisions]);

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(generatedMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([generatedMarkdown], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TUMCREATE_Grant_Report_${selectedProjectId}_${new Date().toISOString().split('T')[0]}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJSON = () => {
    const payload = {
      institution: 'TUMCREATE Research Centre',
      reportTitle: 'Grant Period Progress Export',
      generatedAt: new Date().toISOString(),
      scope: selectedProjectId,
      data: filteredData
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TUMCREATE_Grant_Report_${selectedProjectId}_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 w-full max-w-4xl overflow-hidden max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-800/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <span>Grant Period Progress & Deliverables Studio</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300">
                  PRD §13 & §22
                </span>
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Compile institutional research deliverables, milestone achievements, and blocker audits into grant reports.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Controls & Options */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* Scope Filter */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Grant / Research Stream Scope
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              >
                <option value="all">All Active TUMCREATE Initiatives</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* Reporting Window */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Reporting Window
              </label>
              <select
                value={dateRangePreset}
                onChange={(e) => setDateRangePreset(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              >
                <option value="30">Past 30 Days (Monthly Deliverable)</option>
                <option value="90">Past 90 Days (Quarterly Grant Review)</option>
                <option value="180">Past 180 Days (Semi-Annual Audit)</option>
                <option value="all">Entire Inception to Date</option>
              </select>
            </div>

            {/* Format Selection */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Report Document Format
              </label>
              <div className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setReportFormat('markdown')}
                  className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    reportFormat === 'markdown'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  Markdown
                </button>
                <button
                  type="button"
                  onClick={() => setReportFormat('json')}
                  className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    reportFormat === 'json'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() => setReportFormat('csv')}
                  className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    reportFormat === 'csv'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow-2xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  CSV
                </button>
              </div>
            </div>

          </div>

          {/* Section Checkboxes */}
          <div className="flex flex-wrap items-center gap-4 p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs">
            <span className="font-bold text-zinc-700 dark:text-zinc-300">Sections:</span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={incSummary} onChange={e => setIncSummary(e.target.checked)} className="rounded text-blue-600" />
              <span>Metrics & Health</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={incMilestones} onChange={e => setIncMilestones(e.target.checked)} className="rounded text-blue-600" />
              <span>Deliverable Milestones</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={incBlockers} onChange={e => setIncBlockers(e.target.checked)} className="rounded text-blue-600" />
              <span>Blockers & Resolutions</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={incDecisions} onChange={e => setIncDecisions(e.target.checked)} className="rounded text-blue-600" />
              <span>Technical Decisions</span>
            </label>
          </div>

          {/* Preview Viewport */}
          {reportFormat === 'markdown' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>Preview (Executive Markdown)</span>
                <span>{filteredData.updates.length} updates compiled</span>
              </div>
              <pre className="p-4 bg-zinc-900 text-zinc-100 rounded-xl text-xs font-mono overflow-auto max-h-72 border border-zinc-800 whitespace-pre-wrap leading-relaxed">
                {generatedMarkdown}
              </pre>
            </div>
          )}

          {reportFormat === 'json' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>Structured JSON Object for Institutional Archive</span>
              </div>
              <pre className="p-4 bg-zinc-900 text-emerald-400 rounded-xl text-xs font-mono overflow-auto max-h-72 border border-zinc-800">
                {JSON.stringify({ scope: selectedProjectId, period: dateRangePreset, data: filteredData }, null, 2)}
              </pre>
            </div>
          )}

          {reportFormat === 'csv' && (
            <div className="p-6 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800 text-center space-y-3">
              <FileSpreadsheet className="w-10 h-10 text-emerald-600 mx-auto" />
              <div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Tabular CSV Export Ready</h4>
                <p className="text-xs text-zinc-500">
                  Ready to download structured spreadsheet containing {filteredData.updates.length} updates and {filteredData.milestones.length} milestones.
                </p>
              </div>
              <button
                type="button"
                onClick={exportUpdatesCSV}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download CSV File</span>
              </button>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-800/40">
          <span className="text-xs text-zinc-400">
            Compliant with TUMCREATE data governance & research audit protocols.
          </span>

          <div className="flex items-center gap-2">
            {reportFormat === 'markdown' && (
              <>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied!' : 'Copy Text'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .MD Report</span>
                </button>
              </>
            )}

            {reportFormat === 'json' && (
              <button
                type="button"
                onClick={handleDownloadJSON}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download JSON Payload</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
