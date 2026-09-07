'use client';

import React, { useState } from 'react';
import { useStore } from '@/lib/store';
import {
  KPI,
  Milestone,
  MilestoneCheckpoint,
  KPIStatus,
  MilestoneStatus,
  KPI_STATUS_CONFIG,
  MILESTONE_STATUS_CONFIG,
  ROLE_LABELS
} from '@/types';
import {
  Target,
  Plus,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  User as UserIcon,
  Tag,
  Calendar,
  Layers,
  Edit2,
  Trash2,
  Sparkles,
  Award,
  CheckSquare2,
  Clock,
  ArrowRight,
  ListTodo,
  Search,
} from 'lucide-react';

export default function KPIsPage() {
  const {
    kpis,
    milestones,
    workingAreas,
    users,
    currentUser,
    createKPI,
    updateKPI,
    deleteKPI,
    createMilestone,
    updateMilestone,
    deleteMilestone,
    addMilestoneCheckpoint,
    updateMilestoneCheckpoint,
    deleteMilestoneCheckpoint,
    toggleMilestoneCheckpoint,
    getIndividualKPIProgress,
    getKPIProgress,
  } = useStore();

  // Working Area Modal (Level 1)
  const [isWorkingAreaModalOpen, setIsWorkingAreaModalOpen] = useState(false);
  const [editingWorkingArea, setEditingWorkingArea] = useState<KPI | null>(null);
  const [waName, setWaName] = useState('');
  const [waDescription, setWaDescription] = useState('');
  const [waTargetOutcome, setWaTargetOutcome] = useState('');
  const [waUnit, setWaUnit] = useState('');
  const [waOwnerId, setWaOwnerId] = useState(currentUser?.id || '');

  // KPI Modal (Level 2)
  const [isKpiModalOpen, setIsKpiModalOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState<Milestone | null>(null);
  const [activeWaForKpi, setActiveWaForKpi] = useState<string>('');
  const [kpiName, setKpiName] = useState('');
  const [kpiDescription, setKpiDescription] = useState('');
  const [kpiSchedule, setKpiSchedule] = useState('');
  const [kpiTargetDate, setKpiTargetDate] = useState('');
  const [kpiStatus, setKpiStatus] = useState<MilestoneStatus>('upcoming');

  // Inline Checkpoint Form State (by KPI ID)
  const [checkpointInputByKpi, setCheckpointInputByKpi] = useState<Record<string, { name: string; targetDate: string }>>({});

  // Selected Working Area Tab ('all' or wa.id)
  const [selectedAreaTab, setSelectedAreaTab] = useState<string>('all');
  const [kpiSearchQuery, setKpiSearchQuery] = useState<string>('');

  // Expanded KPIs State
  const [expandedKpiIds, setExpandedKpiIds] = useState<Record<string, boolean>>({});

  const toggleKpiExpanded = (kpiId: string) => {
    setExpandedKpiIds((prev) => ({
      ...prev,
      [kpiId]: prev[kpiId] === undefined ? false : !prev[kpiId],
    }));
  };

  // Working Area Modal open
  const handleOpenWorkingAreaModal = (wa?: KPI) => {
    if (wa) {
      setWaName(wa.name);
      setWaDescription(wa.description || '');
      setWaTargetOutcome(wa.targetOutcome);
      setWaUnit(wa.unit || '');
      setWaOwnerId(wa.ownerId || currentUser?.id || '');
      setEditingWorkingArea(wa);
    } else {
      setWaName('');
      setWaDescription('');
      setWaTargetOutcome('');
      setWaUnit('Deliverables');
      setWaOwnerId(currentUser?.id || '');
      setEditingWorkingArea(null);
    }
    setIsWorkingAreaModalOpen(true);
  };

  const handleSaveWorkingArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waName.trim() || !waTargetOutcome.trim()) return;

    if (editingWorkingArea) {
      updateKPI(editingWorkingArea.id, {
        name: waName.trim(),
        description: waDescription.trim() || undefined,
        targetOutcome: waTargetOutcome.trim(),
        unit: waUnit.trim() || undefined,
        ownerId: waOwnerId,
      });
    } else {
      createKPI({
        name: waName.trim(),
        description: waDescription.trim() || undefined,
        targetOutcome: waTargetOutcome.trim(),
        unit: waUnit.trim() || undefined,
        ownerId: waOwnerId,
      });
    }
    setIsWorkingAreaModalOpen(false);
  };

  // KPI Modal open
  const handleOpenKpiModal = (workingAreaId: string, kpiItem?: Milestone) => {
    setActiveWaForKpi(workingAreaId);
    if (kpiItem) {
      setKpiName(kpiItem.name);
      setKpiDescription(kpiItem.description || '');
      setKpiSchedule(kpiItem.schedule || '');
      setKpiTargetDate(kpiItem.targetDate || '');
      setKpiStatus(kpiItem.status);
      setEditingKpi(kpiItem);
    } else {
      setKpiName('');
      setKpiDescription('');
      setKpiSchedule('Year 1 (Stage 1)');
      setKpiTargetDate('');
      setKpiStatus('upcoming');
      setEditingKpi(null);
    }
    setIsKpiModalOpen(true);
  };

  const handleSaveKpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kpiName.trim() || !activeWaForKpi) return;

    if (editingKpi) {
      updateMilestone(editingKpi.id, {
        name: kpiName.trim(),
        description: kpiDescription.trim() || undefined,
        schedule: kpiSchedule.trim() || undefined,
        targetDate: kpiTargetDate || undefined,
        status: kpiStatus,
      });
    } else {
      createMilestone({
        kpiId: activeWaForKpi,
        name: kpiName.trim(),
        description: kpiDescription.trim() || undefined,
        schedule: kpiSchedule.trim() || undefined,
        targetDate: kpiTargetDate || undefined,
        status: kpiStatus,
      });
    }
    setIsKpiModalOpen(false);
  };

  // Inline Checkpoint Handlers
  const handleCheckpointInputChange = (kpiId: string, field: 'name' | 'targetDate', value: string) => {
    setCheckpointInputByKpi((prev) => ({
      ...prev,
      [kpiId]: {
        name: field === 'name' ? value : prev[kpiId]?.name || '',
        targetDate: field === 'targetDate' ? value : prev[kpiId]?.targetDate || '',
      },
    }));
  };

  const handleAddCheckpoint = (kpiId: string) => {
    const input = checkpointInputByKpi[kpiId];
    if (!input || !input.name.trim()) return;

    addMilestoneCheckpoint(kpiId, {
      name: input.name.trim(),
      targetDate: input.targetDate || undefined,
    });

    setCheckpointInputByKpi((prev) => ({
      ...prev,
      [kpiId]: { name: '', targetDate: '' },
    }));
  };

  // Total checkpoints count across workspace
  const totalCheckpointsCount = milestones.reduce((sum, m) => sum + (m.checkpoints?.length || 0), 0);
  const completedCheckpointsCount = milestones.reduce(
    (sum, m) => sum + (m.checkpoints?.filter((c) => c.isCompleted).length || 0),
    0
  );

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6">
      <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Working Areas, KPIs & Milestones
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                {kpis.length} Working Areas
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                {milestones.length} KPIs
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300">
                {completedCheckpointsCount}/{totalCheckpointsCount} Checkpoints
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-3xl">
              Three-tier outcome hierarchy: research track <strong>Working Areas</strong> contain specific <strong>KPIs</strong>, and under each KPI you can add <strong>Milestone Checkpoints</strong>. Progress updates automatically as checkpoints are completed. All team members can edit.
            </p>
          </div>

          <button
            onClick={() => handleOpenWorkingAreaModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all shrink-0 self-start md:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Working Area</span>
          </button>
        </div>

        {/* Notice on Transparent 3-Tier Hierarchy */}
        <div className="mb-6 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 dark:from-blue-950/20 dark:to-indigo-950/20 border border-blue-200 dark:border-blue-900/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <strong className="text-zinc-900 dark:text-white">Three-Tier Outcome Hierarchy:</strong>{' '}
              <span className="font-semibold text-blue-700 dark:text-blue-300">Working Area</span> (Research Track) →{' '}
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">KPI</span> (Specific Deliverable) →{' '}
              <span className="font-semibold text-purple-700 dark:text-purple-300">Milestone Checkpoints</span> (Verifiable steps). Check off checkpoints to drive real-time KPI and Working Area completion percentages.
            </div>
          </div>
        </div>

        {/* Working Area Tabs & Search Filter */}
        <div className="mb-6 space-y-3">
          {/* Tabs Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1.5 bg-zinc-100 dark:bg-zinc-800/80 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 overflow-x-auto scrollbar-none max-w-full">
              {/* All Working Areas Tab */}
              <button
                type="button"
                onClick={() => setSelectedAreaTab('all')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedAreaTab === 'all'
                    ? 'bg-white dark:bg-zinc-900 text-blue-700 dark:text-blue-400 shadow-xs border border-zinc-200/60 dark:border-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-white/50 dark:hover:bg-zinc-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>All Tracks</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  selectedAreaTab === 'all'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300'
                    : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                }`}>
                  {kpis.length}
                </span>
              </button>

              {/* Individual Working Area Tabs */}
              {kpis.map((wa, idx) => {
                const isSelected = selectedAreaTab === wa.id;
                const progress = getKPIProgress(wa.id);
                // Short name extraction (e.g., "Track 1", "Track 2", etc.)
                const shortLabel = `Track ${idx + 1}`;
                
                return (
                  <button
                    key={wa.id}
                    type="button"
                    onClick={() => setSelectedAreaTab(wa.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs border border-zinc-200/60 dark:border-zinc-700'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-white/50 dark:hover:bg-zinc-800'
                    }`}
                    title={wa.name}
                  >
                    <span>{shortLabel}</span>
                    <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                      progress.percentage > 0
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                    }`}>
                      {progress.percentage}%
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick KPI & Checkpoint Search */}
            <div className="relative shrink-0 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Filter KPIs or checkpoints..."
                value={kpiSearchQuery}
                onChange={(e) => setKpiSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
              />
              {kpiSearchQuery && (
                <button
                  type="button"
                  onClick={() => setKpiSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 text-xs px-1"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Working Areas Stack */}
        <div className="space-y-8">
          {kpis.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center">
              <Target className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">No Working Areas defined yet</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                Define the project&apos;s overarching research tracks to begin organising KPIs and milestone checkpoints.
              </p>
              <button
                onClick={() => handleOpenWorkingAreaModal()}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-sm cursor-pointer"
              >
                Create First Working Area
              </button>
            </div>
          ) : (
            kpis
              .filter((wa) => selectedAreaTab === 'all' || wa.id === selectedAreaTab)
              .map((wa) => {
                const waIdx = kpis.findIndex((item) => item.id === wa.id);
                const waProgress = getKPIProgress(wa.id);
                const allLinkedKpis = milestones.filter((m) => m.kpiId === wa.id);
                const query = kpiSearchQuery.trim().toLowerCase();
                const linkedKpis = query
                  ? allLinkedKpis.filter(
                      (m) =>
                        m.name.toLowerCase().includes(query) ||
                        (m.description && m.description.toLowerCase().includes(query)) ||
                        (m.checkpoints && m.checkpoints.some((cp) => cp.name.toLowerCase().includes(query)))
                    )
                  : allLinkedKpis;
                const owner = users.find((u) => u.id === wa.ownerId);

                return (
                  <div
                    key={wa.id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden"
                  >
                  {/* Working Area Header Banner */}
                  <div className="p-5 border-b border-zinc-200/80 dark:border-zinc-800 bg-gradient-to-b from-zinc-50/60 to-white dark:from-zinc-850/50 dark:to-zinc-900">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      
                      {/* Left: Working Area Information */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            Working Area {waIdx + 1}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${KPI_STATUS_CONFIG[waProgress.status].badgeClass}`}>
                            {KPI_STATUS_CONFIG[waProgress.status].label}
                          </span>
                          {wa.unit && (
                            <span className="text-[10px] font-medium text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                              Unit: {wa.unit}
                            </span>
                          )}
                        </div>

                        <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white leading-tight">
                          {wa.name}
                        </h2>

                        {wa.description && (
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                            {wa.description}
                          </p>
                        )}

                        <div className="flex items-start gap-1.5 text-xs text-zinc-700 dark:text-zinc-300 mt-2.5 bg-blue-50/40 dark:bg-blue-950/20 p-2.5 rounded-xl border border-blue-100 dark:border-blue-900/40">
                          <Target className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
                          <span><strong>Target Outcome:</strong> {wa.targetOutcome}</span>
                        </div>

                        {/* Collaborating Team */}
                        {(() => {
                          const matchingWa = (waIdx >= 0 && workingAreas[waIdx]) ? workingAreas[waIdx] : workingAreas[0];
                          const trackMembers = users.filter((u) => !u.isResigned && u.primaryWorkingAreaId === matchingWa?.id);
                          
                          if (trackMembers.length === 0) return null;

                          return (
                            <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800">
                              <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">Collaborating Team:</span>
                              <div className="flex items-center -space-x-1.5">
                                {trackMembers.map((m) => (
                                  <div
                                    key={m.id}
                                    title={`${m.name} (${ROLE_LABELS[m.role]})`}
                                    className="w-6 h-6 rounded-full ring-2 ring-white dark:ring-zinc-900 bg-blue-600 text-white font-bold text-[10px] flex items-center justify-center overflow-hidden shrink-0"
                                  >
                                    {m.avatarUrl ? (
                                      <img src={m.avatarUrl} alt={m.name} className="w-full h-full object-cover" />
                                    ) : (
                                      m.name.charAt(0)
                                    )}
                                  </div>
                                ))}
                              </div>
                              <span className="text-[11px] text-zinc-400">
                                {trackMembers.map((m) => m.name.split(' ')[0]).join(', ')}
                              </span>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Right: Working Area Rollup Gauge & Actions */}
                      <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
                        <div className="w-full lg:w-72 bg-white dark:bg-zinc-800/80 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700/80 shadow-xs">
                          <div className="flex items-baseline justify-between mb-1.5">
                            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                              Working Area Rollup
                            </span>
                            <span className="text-lg font-black text-blue-600 dark:text-blue-400">
                              {waProgress.percentage}%
                            </span>
                          </div>

                          {/* Progress Bar */}
                          <div className="w-full h-2.5 bg-zinc-100 dark:bg-zinc-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-500 rounded-full ${
                                waProgress.percentage === 100
                                  ? 'bg-emerald-500'
                                  : waProgress.status === 'at_risk'
                                  ? 'bg-amber-500'
                                  : 'bg-blue-600'
                              }`}
                              style={{ width: `${waProgress.percentage}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-2">
                            <span>{waProgress.completed} of {waProgress.total} KPIs completed</span>
                            {owner && <span className="truncate max-w-[110px]">Lead: {owner.name}</span>}
                          </div>
                        </div>

                        {/* Working Area Action Controls (Open to Everyone) */}
                        <div className="flex items-center gap-1.5 self-end">
                          <button
                            onClick={() => handleOpenKpiModal(wa.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add KPI</span>
                          </button>
                          <button
                            onClick={() => handleOpenWorkingAreaModal(wa)}
                            title="Edit Working Area"
                            className="p-1.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete Working Area "${wa.name}" and all ${linkedKpis.length} linked KPIs?`)) {
                                deleteKPI(wa.id);
                              }
                            }}
                            title="Delete Working Area"
                            className="p-1.5 text-zinc-500 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Level 2: KPIs List under this Working Area */}
                  <div className="p-4 sm:p-5 bg-zinc-50/50 dark:bg-zinc-950/40">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                          Key Performance Indicators ({linkedKpis.length})
                        </h3>
                      </div>
                      <span className="text-[11px] text-zinc-500">
                        Check off milestone checkpoints below to advance each KPI
                      </span>
                    </div>

                    {linkedKpis.length === 0 ? (
                      <div className="p-6 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl text-center text-xs text-zinc-400 bg-white/60 dark:bg-zinc-900/40">
                        {query ? (
                          <span>No KPIs or checkpoints matching &quot;{query}&quot; in this Working Area.</span>
                        ) : (
                          <span>No KPIs linked to this working area yet. Click &quot;Add KPI&quot; above to create one.</span>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {linkedKpis.map((kpiItem, kpiIdx) => {
                          const kpiProg = getIndividualKPIProgress(kpiItem.id);
                          const checkpoints = kpiItem.checkpoints || [];
                          const isKpiCompleted = kpiProg.status === 'completed';
                          const isExpanded = expandedKpiIds[kpiItem.id] !== false; // Default expanded

                          return (
                            <div
                              key={kpiItem.id}
                              className={`rounded-xl border transition-all overflow-hidden ${
                                isKpiCompleted
                                  ? 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'
                                  : kpiItem.status === 'blocked'
                                  ? 'bg-rose-50/30 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/50'
                                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs'
                              }`}
                            >
                              {/* KPI Item Header */}
                              <div className="p-4 border-b border-zinc-100 dark:border-zinc-800/80">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                  
                                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                    <button
                                      onClick={() => toggleKpiExpanded(kpiItem.id)}
                                      className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded text-zinc-500 mt-0.5 cursor-pointer"
                                      title={isExpanded ? 'Collapse checkpoints' : 'Expand checkpoints'}
                                    >
                                      {isExpanded ? (
                                        <ChevronDown className="w-4 h-4" />
                                      ) : (
                                        <ChevronRight className="w-4 h-4" />
                                      )}
                                    </button>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2 flex-wrap mb-1">
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                          KPI {waIdx + 1}.{kpiIdx + 1}
                                        </span>
                                        <span className={`px-2 py-0.2 rounded text-[10px] font-semibold border ${MILESTONE_STATUS_CONFIG[kpiProg.status].badgeClass}`}>
                                          {MILESTONE_STATUS_CONFIG[kpiProg.status].label}
                                        </span>
                                        {kpiItem.schedule && (
                                          <span className="text-[10px] font-medium text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded flex items-center gap-1">
                                            <Clock className="w-3 h-3 text-zinc-400" />
                                            <span>{kpiItem.schedule}</span>
                                          </span>
                                        )}
                                        {kpiItem.targetDate && (
                                          <span className="text-[10px] font-medium text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded flex items-center gap-1">
                                            <Calendar className="w-3 h-3 text-zinc-400" />
                                            <span>Target: {kpiItem.targetDate}</span>
                                          </span>
                                        )}
                                      </div>

                                      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                                        {kpiItem.name}
                                      </h4>

                                      {kpiItem.description && (
                                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                                          {kpiItem.description}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  {/* KPI Progress Mini Gauge & Actions */}
                                  <div className="flex items-center gap-3 shrink-0 self-end md:self-auto">
                                    <div className="w-36 sm:w-44">
                                      <div className="flex items-center justify-between text-[11px] mb-1">
                                        <span className="text-zinc-500 font-medium">Progress</span>
                                        <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                                          {kpiProg.percentage}%
                                        </span>
                                      </div>
                                      <div className="w-full h-2 bg-zinc-100 dark:bg-zinc-700 rounded-full overflow-hidden">
                                        <div
                                          className={`h-full transition-all duration-300 rounded-full ${
                                            kpiProg.percentage === 100
                                              ? 'bg-emerald-500'
                                              : 'bg-emerald-600'
                                          }`}
                                          style={{ width: `${kpiProg.percentage}%` }}
                                        />
                                      </div>
                                      <div className="text-[10px] text-zinc-400 text-right mt-0.5">
                                        {kpiProg.completedCheckpoints} of {kpiProg.totalCheckpoints} checkpoints
                                      </div>
                                    </div>

                                    {/* Action Buttons (Open to Everyone) */}
                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() => handleOpenKpiModal(wa.id, kpiItem)}
                                        title="Edit KPI"
                                        className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          if (confirm(`Delete KPI "${kpiItem.name}"?`)) {
                                            deleteMilestone(kpiItem.id);
                                          }
                                        }}
                                        title="Delete KPI"
                                        className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                  </div>

                                </div>
                              </div>

                              {/* Level 3: Milestone Checkpoints under this KPI */}
                              {isExpanded && (
                                <div className="p-4 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
                                      <ListTodo className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                                      <span>Milestone Checkpoints ({checkpoints.length})</span>
                                    </span>
                                    <span className="text-[10px] text-zinc-400">
                                      Toggle checkbox to update KPI progress
                                    </span>
                                  </div>

                                  {/* Checkpoint Items */}
                                  {checkpoints.length === 0 ? (
                                    <div className="p-3 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg text-center text-xs text-zinc-400">
                                      No checkpoints added yet. Add a checkpoint below to begin tracking verifiable steps.
                                    </div>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {checkpoints.map((cp) => (
                                        <div
                                          key={cp.id}
                                          className={`flex items-center justify-between gap-2.5 p-2 rounded-lg border transition-all text-xs ${
                                            cp.isCompleted
                                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/60 dark:border-emerald-900/40 text-zinc-600 dark:text-zinc-400'
                                              : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 shadow-2xs'
                                          }`}
                                        >
                                          <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                            {/* Toggle Checkbox */}
                                            <button
                                              onClick={() => toggleMilestoneCheckpoint(kpiItem.id, cp.id)}
                                              title={cp.isCompleted ? 'Mark incomplete' : 'Mark checkpoint complete'}
                                              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                                                cp.isCompleted
                                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                                  : 'border-zinc-300 dark:border-zinc-600 hover:border-emerald-500 bg-white dark:bg-zinc-800'
                                              }`}
                                            >
                                              {cp.isCompleted && <CheckCircle2 className="w-3 h-3 fill-current" />}
                                            </button>

                                            <span
                                              className={`truncate ${
                                                cp.isCompleted ? 'line-through text-zinc-400 dark:text-zinc-500 font-normal' : 'font-medium'
                                              }`}
                                            >
                                              {cp.name}
                                            </span>
                                          </div>

                                          <div className="flex items-center gap-2 shrink-0">
                                            {cp.targetDate && (
                                              <span className="text-[10px] text-zinc-400 flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                                                <Calendar className="w-2.5 h-2.5" />
                                                <span>{cp.targetDate}</span>
                                              </span>
                                            )}
                                            {cp.isCompleted && cp.completedAt && (
                                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                                                Done {new Date(cp.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                              </span>
                                            )}
                                            <button
                                              onClick={() => deleteMilestoneCheckpoint(kpiItem.id, cp.id)}
                                              title="Delete checkpoint"
                                              className="text-zinc-400 hover:text-rose-600 p-0.5 rounded transition-colors cursor-pointer"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {/* Inline Add Checkpoint Form (Accessible to Everyone) */}
                                  <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    <div className="relative flex-1">
                                      <input
                                        type="text"
                                        value={checkpointInputByKpi[kpiItem.id]?.name || ''}
                                        onChange={(e) => handleCheckpointInputChange(kpiItem.id, 'name', e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddCheckpoint(kpiItem.id);
                                          }
                                        }}
                                        placeholder="Add milestone checkpoint (e.g. Synthesize FPGA bitstream)..."
                                        className="w-full text-xs px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-hidden focus:ring-1 focus:ring-purple-500 shadow-2xs"
                                      />
                                    </div>
                                    <input
                                      type="date"
                                      value={checkpointInputByKpi[kpiItem.id]?.targetDate || ''}
                                      onChange={(e) => handleCheckpointInputChange(kpiItem.id, 'targetDate', e.target.value)}
                                      className="text-xs px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 focus:outline-hidden focus:ring-1 focus:ring-purple-500 shrink-0"
                                      title="Optional target date"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleAddCheckpoint(kpiItem.id)}
                                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors shrink-0 cursor-pointer"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>Add Checkpoint</span>
                                    </button>
                                  </div>

                                </div>
                              )}

                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>
              );
            })
          )}
        </div>

      </div>

      {/* Level 1: Working Area Modal */}
      {isWorkingAreaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              {editingWorkingArea ? 'Edit Working Area' : 'Create New Working Area'}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              A Working Area represents a top-level research track (e.g. RISC-V platform, PQC accelerators, OS development).
            </p>

            <form onSubmit={handleSaveWorkingArea} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Working Area Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={waName}
                  onChange={(e) => setWaName(e.target.value)}
                  placeholder="e.g. Design of an open and verifiable secure platform based on RISC-V processors"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Scope & Platform Description
                </label>
                <textarea
                  rows={2}
                  value={waDescription}
                  onChange={(e) => setWaDescription(e.target.value)}
                  placeholder="e.g. Open-source 64-bit CVA6 platform, 32-bit secure element, PUF key storage..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Target Outcome Deliverable <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={waTargetOutcome}
                  onChange={(e) => setWaTargetOutcome(e.target.value)}
                  placeholder="e.g. Full RTL platform verified with automated regression testsuite, SystemC & FPGA virtual prototypes..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Deliverable Unit
                  </label>
                  <input
                    type="text"
                    value={waUnit}
                    onChange={(e) => setWaUnit(e.target.value)}
                    placeholder="e.g. Prototypes, GDSII streams"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Responsible Lead
                  </label>
                  <select
                    value={waOwnerId}
                    onChange={(e) => setWaOwnerId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    {users.filter(u => !u.isResigned).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({ROLE_LABELS[u.role]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsWorkingAreaModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm cursor-pointer"
                >
                  {editingWorkingArea ? 'Save Changes' : 'Create Working Area'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Level 2: KPI Modal */}
      {isKpiModalOpen && (() => {
        const activeWa = kpis.find((w) => w.id === activeWaForKpi);

        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
                {editingKpi ? 'Edit KPI Deliverable' : 'Add KPI Deliverable'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3.5">
                Define a specific deliverable or Key Performance Indicator under this research working area.
              </p>

              {/* Working Area Context Banner */}
              {activeWa && (
                <div className="p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 rounded-xl mb-3.5 flex items-start gap-2 text-xs">
                  <Target className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">
                      Parent Working Area
                    </span>
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                      {activeWa.name}
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveKpi} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    KPI Deliverable Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={kpiName}
                    onChange={(e) => setKpiName(e.target.value)}
                    placeholder="e.g. Select and design RISC-V platform"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Schedule / Project Stage
                    </label>
                    <span className="text-[10px] text-zinc-400">e.g. Year 1 – Year 3 (Stage 1)</span>
                  </div>
                  <input
                    type="text"
                    value={kpiSchedule}
                    onChange={(e) => setKpiSchedule(e.target.value)}
                    placeholder="e.g. Year 1 (Stage 1), Year 2 (Stage 1)..."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Status
                    </label>
                    <select
                      value={kpiStatus}
                      onChange={(e) => setKpiStatus(e.target.value as MilestoneStatus)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="in_progress">In Progress</option>
                      <option value="blocked">Blocked</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Target Completion Date
                    </label>
                    <input
                      type="date"
                      value={kpiTargetDate}
                      onChange={(e) => setKpiTargetDate(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Description & Deliverable Target
                  </label>
                  <textarea
                    rows={3}
                    value={kpiDescription}
                    onChange={(e) => setKpiDescription(e.target.value)}
                    placeholder="Describe the milestone deliverable, technical specifications, or verification requirements..."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setIsKpiModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm cursor-pointer"
                  >
                    {editingKpi ? 'Save Changes' : 'Create KPI'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
