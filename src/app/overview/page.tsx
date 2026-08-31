'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { ProjectStatusBadge } from '@/components/project/ProjectStatusBadge';
import { 
  BarChart3, 
  Flag, 
  AlertOctagon, 
  Users, 
  FolderKanban, 
  Calendar, 
  Sparkles, 
  FileSpreadsheet, 
  FileJson, 
  CheckCircle2, 
  Clock, 
  ChevronRight, 
  Building2, 
  Layers, 
  Copy, 
  Check, 
  Share2, 
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  Zap,
  Download
} from 'lucide-react';

export default function OrganisationOverviewPage() {
  const { 
    projects, 
    milestones, 
    visibleUpdates, 
    users, 
    usersMap, 
    exportUpdatesCSV,
    exportSummaryJSON 
  } = useStore();

  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [showDigestModal, setShowDigestModal] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);

  // Digest Studio Configuration States (PRD Section 22)
  const [digestDays, setDigestDays] = useState<number>(7);
  const [digestProjectId, setDigestProjectId] = useState<string>('all');
  const [digestFormat, setDigestFormat] = useState<'markdown' | 'html'>('markdown');
  const [incBlockers, setIncBlockers] = useState(true);
  const [incAchievements, setIncAchievements] = useState(true);
  const [incMilestones, setIncMilestones] = useState(true);
  const [incHealth, setIncHealth] = useState(true);

  // Filtered projects
  const filteredProjects = useMemo(() => {
    if (selectedStatusFilter === 'all') return projects;
    return projects.filter(p => p.status === selectedStatusFilter);
  }, [projects, selectedStatusFilter]);

  // Project Health Stats
  const healthStats = useMemo(() => {
    const total = projects.length;
    const onTrack = projects.filter(p => p.status === 'on_track').length;
    const atRisk = projects.filter(p => p.status === 'at_risk').length;
    const blocked = projects.filter(p => p.status === 'blocked').length;
    const completed = projects.filter(p => p.status === 'completed').length;
    const onHold = projects.filter(p => p.status === 'on_hold' || p.status === 'not_started').length;

    return { total, onTrack, atRisk, blocked, completed, onHold };
  }, [projects]);

  // Active Blockers across the entire organisation
  const activeBlockers = useMemo(() => {
    return visibleUpdates.filter(u => u.updateType === 'blocked');
  }, [visibleUpdates]);

  // Recent Completed Achievements
  const recentAchievements = useMemo(() => {
    return visibleUpdates.filter(u => u.updateType === 'completed').slice(0, 5);
  }, [visibleUpdates]);

  // Upcoming cross-project milestones
  const upcomingMilestones = useMemo(() => {
    return [...milestones]
      .filter(m => m.status !== 'completed')
      .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
      .slice(0, 6);
  }, [milestones]);

  // Generate Executive Weekly Digest (Markdown or HTML) based on live settings
  const digestContent = useMemo(() => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - digestDays);

    const relevantUpdates = visibleUpdates.filter(u => {
      const isWithinDate = new Date(u.createdAt) >= cutoffDate;
      if (!isWithinDate) return false;
      if (digestProjectId === 'all') return true;
      return u.projectId === digestProjectId;
    });

    const relevantBlockers = relevantUpdates.filter(u => u.updateType === 'blocked');
    const relevantWins = relevantUpdates.filter(u => u.updateType === 'completed');

    const relevantProjects = digestProjectId === 'all' 
      ? projects 
      : projects.filter(p => p.id === digestProjectId);

    const relevantMilestones = milestones
      .filter(m => {
        if (digestProjectId !== 'all' && m.projectId !== digestProjectId) return false;
        return m.status !== 'completed';
      })
      .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
      .slice(0, 8);

    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const projectScopeLabel = digestProjectId === 'all' 
      ? 'All TUMCREATE Research Projects' 
      : (projects.find(p => p.id === digestProjectId)?.name || 'Research Project');

    if (digestFormat === 'markdown') {
      let text = `# TUMCREATE Research Progress — Executive Digest (${dateStr})\n`;
      text += `**Scope:** ${projectScopeLabel} | **Period:** Past ${digestDays} Days\n\n`;

      if (incHealth) {
        text += `## 1. Portfolio Health Overview\n`;
        text += `- Active Projects: ${relevantProjects.length}\n`;
        text += `- On Track: ${relevantProjects.filter(p => p.status === 'on_track').length} | At Risk: ${relevantProjects.filter(p => p.status === 'at_risk').length} | Blocked: ${relevantProjects.filter(p => p.status === 'blocked').length} | Completed: ${relevantProjects.filter(p => p.status === 'completed').length}\n\n`;
      }

      if (incBlockers) {
        text += `## 2. Active Technical Blockers (${relevantBlockers.length})\n`;
        if (relevantBlockers.length === 0) {
          text += `None reported. All research streams progressing normally.\n\n`;
        } else {
          relevantBlockers.forEach(b => {
            const author = usersMap.get(b.authorId)?.name || b.authorId;
            const proj = b.projectId ? projects.find(p => p.id === b.projectId) : null;
            text += `- **[${author} - ${proj?.name || 'General'}]**: ${b.text}\n`;
          });
          text += `\n`;
        }
      }

      if (incMilestones) {
        text += `## 3. Upcoming Milestones Horizon\n`;
        if (relevantMilestones.length === 0) {
          text += `No upcoming milestones scheduled for this scope.\n\n`;
        } else {
          relevantMilestones.forEach(m => {
            const proj = projects.find(p => p.id === m.projectId);
            text += `- **${m.name}** (${m.targetDate}) — *${proj?.name || 'Project'}* [Status: ${m.status}]\n`;
          });
          text += `\n`;
        }
      }

      if (incAchievements) {
        text += `## 4. Key Completed Achievements\n`;
        if (relevantWins.length === 0) {
          text += `No completion posts during this period.\n\n`;
        } else {
          relevantWins.forEach(a => {
            const author = usersMap.get(a.authorId)?.name || a.authorId;
            text += `- **${author}**: ${a.text}\n`;
          });
        }
      }

      return text;
    } else {
      // HTML Email format
      let html = `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; color: #1e293b; line-height: 1.5;">\n`;
      html += `  <div style="background: #2563eb; color: #ffffff; padding: 20px; border-radius: 12px; margin-bottom: 20px;">\n`;
      html += `    <h1 style="margin: 0; font-size: 20px;">TUMCREATE Research Digest</h1>\n`;
      html += `    <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.9;">${projectScopeLabel} &bull; ${dateStr}</p>\n`;
      html += `  </div>\n\n`;

      if (incHealth) {
        html += `  <div style="margin-bottom: 20px; padding: 16px; border: 1px solid #e2e8f0; border-radius: 8px;">\n`;
        html += `    <h2 style="margin: 0 0 8px 0; font-size: 15px; color: #0f172a;">Portfolio Health</h2>\n`;
        html += `    <p style="margin: 0; font-size: 13px;">Projects: <strong>${relevantProjects.length}</strong> &bull; On Track: <span style="color: #16a34a;">${relevantProjects.filter(p => p.status === 'on_track').length}</span> &bull; At Risk: <span style="color: #d97706;">${relevantProjects.filter(p => p.status === 'at_risk').length}</span> &bull; Blocked: <span style="color: #dc2626;">${relevantProjects.filter(p => p.status === 'blocked').length}</span></p>\n`;
        html += `  </div>\n\n`;
      }

      if (incBlockers) {
        html += `  <div style="margin-bottom: 20px; padding: 16px; border: 1px solid #fecdd3; background: #fff1f2; border-radius: 8px;">\n`;
        html += `    <h2 style="margin: 0 0 8px 0; font-size: 15px; color: #9f1239;">Active Blockers (${relevantBlockers.length})</h2>\n`;
        if (relevantBlockers.length === 0) {
          html += `    <p style="margin: 0; font-size: 13px; color: #64748b;">No active blockers reported.</p>\n`;
        } else {
          html += `    <ul style="margin: 0; padding-left: 20px; font-size: 13px;">\n`;
          relevantBlockers.forEach(b => {
            const author = usersMap.get(b.authorId)?.name || b.authorId;
            html += `      <li style="margin-bottom: 6px;"><strong>${author}:</strong> ${b.text}</li>\n`;
          });
          html += `    </ul>\n`;
        }
        html += `  </div>\n\n`;
      }

      if (incMilestones) {
        html += `  <div style="margin-bottom: 20px; padding: 16px; border: 1px solid #e2e8f0; border-radius: 8px;">\n`;
        html += `    <h2 style="margin: 0 0 8px 0; font-size: 15px; color: #0f172a;">Upcoming Milestones</h2>\n`;
        html += `    <ul style="margin: 0; padding-left: 20px; font-size: 13px;">\n`;
        relevantMilestones.forEach(m => {
          const proj = projects.find(p => p.id === m.projectId);
          html += `      <li style="margin-bottom: 6px;"><strong>${m.name}</strong> (${m.targetDate}) &bull; <em>${proj?.name || 'Project'}</em></li>\n`;
        });
        html += `    </ul>\n`;
        html += `  </div>\n\n`;
      }

      html += `</div>`;
      return html;
    }
  }, [visibleUpdates, digestDays, digestProjectId, digestFormat, incBlockers, incAchievements, incMilestones, incHealth, projects, milestones, usersMap]);

  const copyDigestToClipboard = () => {
    navigator.clipboard.writeText(digestContent);
    setCopiedDigest(true);
    setTimeout(() => setCopiedDigest(false), 2500);
  };

  const handleDownloadDigest = () => {
    const ext = digestFormat === 'markdown' ? 'md' : 'html';
    const mime = digestFormat === 'markdown' ? 'text/markdown' : 'text/html';
    const blob = new Blob([digestContent], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TUMCREATE_Research_Digest_${new Date().toISOString().split('T')[0]}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <Building2 className="w-4 h-4" />
            <span>TUMCREATE Research Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight mt-1">
            Organisation Research Overview
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">
            High-level portfolio visibility across all research groups, active milestones, blocker radar, and interdisciplinary coordination.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowDigestModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-sm transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Weekly Digest</span>
          </button>

          <button
            onClick={exportUpdatesCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>CSV Feed</span>
          </button>

          <button
            onClick={exportSummaryJSON}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>JSON Report</span>
          </button>
        </div>
      </div>

      {/* Portfolio Health Matrix Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Total Projects</span>
            <FolderKanban className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-2">
            {healthStats.total}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1">
            <span>{projects.length} active initiatives</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-emerald-200/80 dark:border-emerald-900/60 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">On Track</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-2">
            {healthStats.onTrack}
          </div>
          <div className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 mt-1">
            {Math.round((healthStats.onTrack / (healthStats.total || 1)) * 100)}% of portfolio
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-amber-900/60 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">At Risk</span>
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-2">
            {healthStats.atRisk}
          </div>
          <div className="text-[11px] text-amber-600/80 dark:text-amber-400/80 mt-1">
            Under active review
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-rose-200/80 dark:border-rose-900/60 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">Blocked</span>
            <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-2">
            {healthStats.blocked}
          </div>
          <div className="text-[11px] text-rose-600/80 dark:text-rose-400/80 mt-1">
            Needs coordination
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Milestones</span>
            <Flag className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-2">
            {upcomingMilestones.length}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Next target dates
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Researchers</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-2">
            {users.length}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Active contributors
          </div>
        </div>

      </div>

      {/* Main Grid: Left 8 cols (Milestones & Team Summaries) + Right 4 cols (Blocker Radar & Achievements) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Upcoming Milestones Horizon */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                    Cross-Project Milestones Horizon
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Chronological roadmap of key deliverables across TUMCREATE initiatives
                  </p>
                </div>
              </div>
              <Link
                href="/projects"
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <span>View All Projects</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {upcomingMilestones.map((ms) => {
                const project = projects.find(p => p.id === ms.projectId);
                const isDelayed = ms.status === 'delayed';
                const isInProgress = ms.status === 'in_progress';
                return (
                  <div
                    key={ms.id}
                    className="p-3.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200/70 dark:border-zinc-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {ms.name}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                          isDelayed
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            : isInProgress
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300'
                        }`}>
                          {ms.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <Link 
                          href={`/projects/${project?.id}`} 
                          className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                        >
                          {project?.name || 'Project'}
                        </Link>
                        {ms.description && (
                          <>
                            <span>•</span>
                            <span className="truncate">{ms.description}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 flex-shrink-0 self-start sm:self-auto">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{ms.targetDate}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Research Projects Portfolio & Streams */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span>Research Projects & Streams</span>
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Real-time status, PI assignments, and progress indicators
                </p>
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl text-xs overflow-x-auto">
                {['all', 'on_track', 'at_risk', 'blocked', 'completed'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors capitalize cursor-pointer ${
                      selectedStatusFilter === st
                        ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-2xs font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredProjects.map((project) => {
                const lead = usersMap.get(project.leadId);
                const projMilestones = milestones.filter(m => m.projectId === project.id);
                const completedMs = projMilestones.filter(m => m.status === 'completed').length;
                const progressPct = projMilestones.length > 0 ? Math.round((completedMs / projMilestones.length) * 100) : 0;

                return (
                  <div
                    key={project.id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-2xs flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700 transition-all"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/projects/${project.id}`}
                          className="text-sm font-bold text-zinc-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          {project.name}
                        </Link>
                        <ProjectStatusBadge status={project.status} size="sm" />
                      </div>

                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>

                      {/* Progress Bar */}
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px] text-zinc-500">
                          <span>Milestone Deliverables</span>
                          <span className="font-mono font-semibold">{progressPct}% ({completedMs}/{projMilestones.length})</span>
                        </div>
                        <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Lead & Timeline */}
                      <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-500">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          Lead: {lead ? lead.name : 'Unassigned'}
                        </span>
                        <span className="font-mono text-[11px]">
                          {project.startDate} {project.targetEndDate ? `→ ${project.targetEndDate}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Column (4 cols): Active Blockers Radar & Recent Achievements */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Active Blocker Radar */}
          <div className="bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200 font-bold text-sm">
                <AlertOctagon className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>Inter-Team Blocker Radar</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200">
                {activeBlockers.length} Active
              </span>
            </div>

            <p className="text-xs text-rose-700 dark:text-rose-300 mb-4">
              Blockers requiring technical input, hardware bench time, or cross-team collaboration.
            </p>

            {activeBlockers.length === 0 ? (
              <div className="p-4 bg-white dark:bg-zinc-900 rounded-xl text-center text-xs text-zinc-500">
                No active blockers reported.
              </div>
            ) : (
              <div className="space-y-2.5">
                {activeBlockers.map((blk) => {
                  const author = usersMap.get(blk.authorId);
                  const project = blk.projectId ? projects.find(p => p.id === blk.projectId) : null;
                  return (
                    <div
                      key={blk.id}
                      className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-rose-200 dark:border-rose-900 shadow-2xs space-y-2"
                    >
                      <p className="text-xs text-zinc-800 dark:text-zinc-200 font-medium">
                        {blk.text}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                        <span className="font-semibold text-rose-700 dark:text-rose-300">
                          {author?.name || 'Researcher'}
                        </span>
                        <span>{project ? project.name.split(' ')[0] : 'General'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Achievements Stream */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-zinc-900 dark:text-white font-bold text-sm">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Recent Major Milestones & Wins</span>
            </div>

            <div className="space-y-3">
              {recentAchievements.map((ach) => {
                const author = usersMap.get(ach.authorId);
                const project = ach.projectId ? projects.find(p => p.id === ach.projectId) : null;
                return (
                  <div
                    key={ach.id}
                    className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200/80 dark:border-zinc-700/60 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        {author?.name}
                      </span>
                      <span className="text-zinc-400">
                        {new Date(ach.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-800 dark:text-zinc-200 font-medium line-clamp-2">
                      {ach.text}
                    </p>
                    {project && (
                      <div className="text-[10px] text-zinc-500">
                        Project: <span className="font-semibold">{project.name}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>

      {/* Weekly Executive Digest Studio Modal (PRD Section 22) */}
      {showDigestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-3xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 flex-shrink-0">
              <div className="flex items-center gap-2 text-zinc-900 dark:text-white font-bold text-base">
                <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <span>Executive Research Digest Studio</span>
              </div>
              <button
                onClick={() => setShowDigestModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-sm font-semibold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Customization Controls Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 flex-shrink-0 text-xs">
              {/* Period */}
              <div>
                <label className="block text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                  Time Window
                </label>
                <select
                  value={digestDays}
                  onChange={(e) => setDigestDays(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value={7}>Past 7 Days</option>
                  <option value={14}>Past 14 Days</option>
                  <option value={30}>Past 30 Days</option>
                </select>
              </div>

              {/* Project Scope */}
              <div>
                <label className="block text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                  Project Scope
                </label>
                <select
                  value={digestProjectId}
                  onChange={(e) => setDigestProjectId(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">All Research Projects</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Format Toggle */}
              <div>
                <label className="block text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                  Output Format
                </label>
                <div className="flex items-center p-0.5 bg-zinc-200/60 dark:bg-zinc-900 rounded-xl border border-zinc-300/60 dark:border-zinc-700">
                  <button
                    onClick={() => setDigestFormat('markdown')}
                    className={`flex-1 py-1 rounded-lg font-semibold text-center transition-colors cursor-pointer ${
                      digestFormat === 'markdown'
                        ? 'bg-white dark:bg-zinc-800 text-blue-600 dark:text-blue-400 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    Markdown
                  </button>
                  <button
                    onClick={() => setDigestFormat('html')}
                    className={`flex-1 py-1 rounded-lg font-semibold text-center transition-colors cursor-pointer ${
                      digestFormat === 'html'
                        ? 'bg-white dark:bg-zinc-800 text-blue-600 dark:text-blue-400 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    HTML Email
                  </button>
                </div>
              </div>
            </div>

            {/* Section Inclusion Checkboxes */}
            <div className="flex flex-wrap items-center gap-3 px-1 text-[11px] text-zinc-600 dark:text-zinc-400 flex-shrink-0">
              <span className="font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Include:</span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={incHealth}
                  onChange={(e) => setIncHealth(e.target.checked)}
                  className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Portfolio Health</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={incBlockers}
                  onChange={(e) => setIncBlockers(e.target.checked)}
                  className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Blockers Radar</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={incMilestones}
                  onChange={(e) => setIncMilestones(e.target.checked)}
                  className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Upcoming Milestones</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={incAchievements}
                  onChange={(e) => setIncAchievements(e.target.checked)}
                  className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Recent Wins</span>
              </label>
            </div>

            {/* Live Preview Box */}
            <div className="flex-1 overflow-hidden flex flex-col min-h-0 bg-zinc-900 rounded-2xl border border-zinc-800">
              <div className="px-3.5 py-2 border-b border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                <span>{digestFormat === 'markdown' ? 'digest.md' : 'digest.html'}</span>
                <span>{digestContent.length} characters</span>
              </div>
              <pre className="flex-1 p-4 text-zinc-100 text-xs font-mono overflow-auto whitespace-pre-wrap leading-relaxed select-all">
                {digestContent}
              </pre>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 flex-shrink-0">
              <span className="text-[11px] text-zinc-400">
                Ready to paste into email, Slack announcements, or TUMCREATE wiki reports.
              </span>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  onClick={handleDownloadDigest}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download file</span>
                </button>

                <button
                  onClick={copyDigestToClipboard}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors cursor-pointer"
                >
                  {copiedDigest ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy formatted text</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
