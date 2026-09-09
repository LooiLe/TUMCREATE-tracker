'use client';

import React, { useState } from 'react';
import { useStore } from '@/lib/store';
import {
  KPI,
  WorkingArea,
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
  GripVertical,
  ChevronUp,
} from 'lucide-react';

export default function KPIsPage() {
  const {
    kpis,
    milestones,
    workingAreas,
    users,
    currentUser,
    createWorkingArea,
    updateWorkingArea,
    deleteWorkingArea,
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
    reorderMilestone,
    moveMilestone,
    reorderMilestoneCheckpoint,
    moveMilestoneCheckpoint,
  } = useStore();

  // Working Area Modal (Level 1)
  const [isWorkingAreaModalOpen, setIsWorkingAreaModalOpen] = useState(false);
  const [editingWorkingArea, setEditingWorkingArea] = useState<WorkingArea | null>(null);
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

  // Checkpoint Modal (Level 3)
  const [isCheckpointModalOpen, setIsCheckpointModalOpen] = useState(false);
  const [editingCheckpoint, setEditingCheckpoint] = useState<{ kpiId: string; checkpoint: MilestoneCheckpoint } | null>(null);
  const [cpKpiId, setCpKpiId] = useState<string>('');
  const [cpName, setCpName] = useState('');
  const [cpDescription, setCpDescription] = useState('');
  const [cpTargetDate, setCpTargetDate] = useState('');
  const [cpIsCompleted, setCpIsCompleted] = useState(false);

  // Delete Confirmation States
  const [workingAreaToDelete, setWorkingAreaToDelete] = useState<{
    area: WorkingArea;
    linkedKpiCount: number;
  } | null>(null);
  const [kpiToDelete, setKpiToDelete] = useState<Milestone | null>(null);
  const [checkpointToDelete, setCheckpointToDelete] = useState<{
    kpiId: string;
    checkpoint: MilestoneCheckpoint;
    kpiTitle?: string;
  } | null>(null);

  // Selected Working Area Tab ('all' or wa.id)
  const [selectedAreaTab, setSelectedAreaTab] = useState<string>('all');
  const [kpiSearchQuery, setKpiSearchQuery] = useState<string>('');

  // Drag-and-Drop Reorder State
  const [draggingKpiId, setDraggingKpiId] = useState<string | null>(null);
  const [dragOverKpiId, setDragOverKpiId] = useState<string | null>(null);
  const [draggingCpId, setDraggingCpId] = useState<string | null>(null);
  const [dragOverCpId, setDragOverCpId] = useState<string | null>(null);

  // Expanded KPIs State
  const [expandedKpiIds, setExpandedKpiIds] = useState<Record<string, boolean>>({});

  const toggleKpiExpanded = (kpiId: string) => {
    setExpandedKpiIds((prev) => ({
      ...prev,
      [kpiId]: prev[kpiId] === undefined ? false : !prev[kpiId],
    }));
  };

  // Working Area Modal open
  const handleOpenWorkingAreaModal = (wa?: WorkingArea) => {
    if (wa) {
      setWaName(wa.name);
      setWaDescription(wa.description || '');
      const waIdx = workingAreas.findIndex((w) => w.id === wa.id);
      const correspondingKpi = kpis.find((k) => k.id === wa.id) || (waIdx !== -1 ? kpis[waIdx] : null);
      setWaTargetOutcome(correspondingKpi?.targetOutcome || '');
      setWaUnit(correspondingKpi?.unit || 'Deliverables');
      setWaOwnerId(correspondingKpi?.ownerId || currentUser?.id || '');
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
    if (!waName.trim()) return;

    if (editingWorkingArea) {
      updateWorkingArea(editingWorkingArea.id, waName.trim(), waDescription.trim() || undefined);
      const waIdx = workingAreas.findIndex((w) => w.id === editingWorkingArea.id);
      const correspondingKpi = kpis.find((k) => k.id === editingWorkingArea.id) || (waIdx !== -1 ? kpis[waIdx] : null);
      if (correspondingKpi) {
        updateKPI(correspondingKpi.id, {
          name: waName.trim(),
          description: waDescription.trim() || undefined,
          targetOutcome: waTargetOutcome.trim() || correspondingKpi.targetOutcome,
          unit: waUnit.trim() || undefined,
          ownerId: waOwnerId,
        });
      }
    } else {
      createWorkingArea(waName.trim(), waDescription.trim() || undefined);
      createKPI({
        name: waName.trim(),
        description: waDescription.trim() || undefined,
        targetOutcome: waTargetOutcome.trim() || 'Key research deliverables and platform milestones',
        unit: waUnit.trim() || 'Deliverables',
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
      const waIdx = workingAreas.findIndex((w) => w.id === activeWaForKpi);
      const correspondingKpi = kpis.find((k) => k.id === activeWaForKpi) || (waIdx !== -1 ? kpis[waIdx] : null);
      createMilestone({
        kpiId: correspondingKpi?.id || activeWaForKpi,
        workingAreaId: activeWaForKpi,
        name: kpiName.trim(),
        description: kpiDescription.trim() || undefined,
        schedule: kpiSchedule.trim() || undefined,
        targetDate: kpiTargetDate || undefined,
        status: kpiStatus,
      });
    }
    setIsKpiModalOpen(false);
  };

  // Checkpoint Modal Handlers
  const handleOpenCheckpointModal = (kpiId?: string, cp?: MilestoneCheckpoint) => {
    if (cp && kpiId) {
      setEditingCheckpoint({ kpiId, checkpoint: cp });
      setCpKpiId(kpiId);
      setCpName(cp.name);
      setCpDescription(cp.description || '');
      setCpTargetDate(cp.targetDate || '');
      setCpIsCompleted(cp.isCompleted);
    } else {
      setEditingCheckpoint(null);
      const defaultKpiId =
        kpiId ||
        (selectedAreaTab !== 'all' ? milestones.find((m) => m.kpiId === selectedAreaTab)?.id : milestones[0]?.id) ||
        milestones[0]?.id ||
        '';
      setCpKpiId(defaultKpiId);
      setCpName('');
      setCpDescription('');
      setCpTargetDate('');
      setCpIsCompleted(false);
    }
    setIsCheckpointModalOpen(true);
  };

  const handleSaveCheckpoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpName.trim() || !cpKpiId) return;

    if (editingCheckpoint) {
      const originalKpiId = editingCheckpoint.kpiId;
      const cpId = editingCheckpoint.checkpoint.id;

      if (originalKpiId === cpKpiId) {
        updateMilestoneCheckpoint(cpKpiId, cpId, {
          name: cpName.trim(),
          description: cpDescription.trim() || undefined,
          targetDate: cpTargetDate || undefined,
          isCompleted: cpIsCompleted,
        });
      } else {
        // Reassigned to another KPI
        deleteMilestoneCheckpoint(originalKpiId, cpId);
        addMilestoneCheckpoint(cpKpiId, {
          name: cpName.trim(),
          description: cpDescription.trim() || undefined,
          targetDate: cpTargetDate || undefined,
        });
      }
    } else {
      addMilestoneCheckpoint(cpKpiId, {
        name: cpName.trim(),
        description: cpDescription.trim() || undefined,
        targetDate: cpTargetDate || undefined,
      });
    }

    setIsCheckpointModalOpen(false);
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
                {workingAreas.length} Working Areas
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

          <div className="flex items-center gap-2 self-start md:self-auto shrink-0 flex-wrap">
            <button
              onClick={() => handleOpenCheckpointModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Checkpoint</span>
            </button>
          </div>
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
                  {workingAreas.length}
                </span>
              </button>

              {/* Individual Working Area Tabs */}
              {workingAreas.map((wa, idx) => {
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
          {workingAreas.length === 0 ? (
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
            workingAreas
              .filter((wa) => selectedAreaTab === 'all' || wa.id === selectedAreaTab)
              .map((wa) => {
                const waIdx = workingAreas.findIndex((item) => item.id === wa.id);
                const waProgress = getKPIProgress(wa.id);
                const allLinkedKpis = milestones.filter((m) => m.workingAreaId === wa.id || m.kpiId === wa.id);
                const query = kpiSearchQuery.trim().toLowerCase();
                const linkedKpis = query
                  ? allLinkedKpis.filter(
                      (m) =>
                        m.name.toLowerCase().includes(query) ||
                        (m.description && m.description.toLowerCase().includes(query)) ||
                        (m.checkpoints && m.checkpoints.some((cp) => cp.name.toLowerCase().includes(query)))
                    )
                  : allLinkedKpis;
                const correspondingKpi = kpis.find((k) => k.id === wa.id) || (waIdx !== -1 ? kpis[waIdx] : null);
                const owner = users.find((u) => u.id === correspondingKpi?.ownerId) || users.find((u) => (u.workingAreaIds ? u.workingAreaIds.includes(wa.id) : u.primaryWorkingAreaId === wa.id));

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
                          {correspondingKpi?.unit && (
                            <span className="text-[10px] font-medium text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                              Unit: {correspondingKpi.unit}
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
                          <span><strong>Target Outcome:</strong> {correspondingKpi?.targetOutcome || wa.description || 'Deliver research outcomes and milestones'}</span>
                        </div>

                        {/* Collaborating Team */}
                        {(() => {
                          const trackMembers = users.filter((u) => !u.isResigned && (u.workingAreaIds ? u.workingAreaIds.includes(wa.id) : u.primaryWorkingAreaId === wa.id));
                          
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
                            onClick={() =>
                              setWorkingAreaToDelete({
                                area: wa,
                                linkedKpiCount: linkedKpis.length,
                              })
                            }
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
                          const isDragging = draggingKpiId === kpiItem.id;
                          const isDragOver = dragOverKpiId === kpiItem.id;

                          return (
                            <div
                              key={kpiItem.id}
                              draggable={true}
                              onDragStart={(e) => {
                                setDraggingKpiId(kpiItem.id);
                                e.dataTransfer.setData('text/plain', kpiItem.id);
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'move';
                                if (dragOverKpiId !== kpiItem.id) setDragOverKpiId(kpiItem.id);
                              }}
                              onDragLeave={() => {
                                if (dragOverKpiId === kpiItem.id) setDragOverKpiId(null);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                if (draggingKpiId && draggingKpiId !== kpiItem.id) {
                                  reorderMilestone(wa.id, draggingKpiId, kpiItem.id);
                                }
                                setDraggingKpiId(null);
                                setDragOverKpiId(null);
                              }}
                              onDragEnd={() => {
                                setDraggingKpiId(null);
                                setDragOverKpiId(null);
                              }}
                              className={`rounded-xl border transition-all overflow-hidden ${
                                isDragging ? 'opacity-40 border-dashed border-blue-400 dark:border-blue-500 scale-[0.99]' : ''
                              } ${
                                isDragOver ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-zinc-900 border-blue-400' : ''
                              } ${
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
                                  
                                  <div className="flex items-start gap-2 flex-1 min-w-0">
                                    {/* Drag Handle & Reorder Controls */}
                                    <div className="flex items-center gap-0.5 text-zinc-400 shrink-0 mt-0.5">
                                      <div
                                        className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 cursor-grab active:cursor-grabbing rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                        title="Drag to reorder KPI"
                                      >
                                        <GripVertical className="w-4 h-4" />
                                      </div>
                                      <div className="flex flex-col -space-y-1">
                                        <button
                                          type="button"
                                          disabled={kpiIdx === 0}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            moveMilestone(wa.id, kpiItem.id, 'up');
                                          }}
                                          title="Move KPI Up"
                                          className="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 disabled:opacity-20 disabled:cursor-not-allowed rounded cursor-pointer"
                                        >
                                          <ChevronUp className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={kpiIdx === linkedKpis.length - 1}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            moveMilestone(wa.id, kpiItem.id, 'down');
                                          }}
                                          title="Move KPI Down"
                                          className="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 disabled:opacity-20 disabled:cursor-not-allowed rounded cursor-pointer"
                                        >
                                          <ChevronDown className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>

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
                                        onClick={() => setKpiToDelete(kpiItem)}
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
                                      {checkpoints.map((cp, cpIdx) => {
                                        const isCpDragging = draggingCpId === cp.id;
                                        const isCpDragOver = dragOverCpId === cp.id;

                                        return (
                                          <div
                                            key={cp.id}
                                            draggable={true}
                                            onDragStart={(e) => {
                                              e.stopPropagation();
                                              setDraggingCpId(cp.id);
                                              e.dataTransfer.setData('text/plain', cp.id);
                                              e.dataTransfer.effectAllowed = 'move';
                                            }}
                                            onDragOver={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              e.dataTransfer.dropEffect = 'move';
                                              if (dragOverCpId !== cp.id) setDragOverCpId(cp.id);
                                            }}
                                            onDragLeave={(e) => {
                                              e.stopPropagation();
                                              if (dragOverCpId === cp.id) setDragOverCpId(null);
                                            }}
                                            onDrop={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              if (draggingCpId && draggingCpId !== cp.id) {
                                                reorderMilestoneCheckpoint(kpiItem.id, draggingCpId, cp.id);
                                              }
                                              setDraggingCpId(null);
                                              setDragOverCpId(null);
                                            }}
                                            onDragEnd={(e) => {
                                              e.stopPropagation();
                                              setDraggingCpId(null);
                                              setDragOverCpId(null);
                                            }}
                                            className={`flex items-center justify-between gap-2.5 p-2 rounded-lg border transition-all text-xs ${
                                              isCpDragging ? 'opacity-40 border-dashed border-purple-400 dark:border-purple-500 scale-[0.99]' : ''
                                            } ${
                                              isCpDragOver ? 'ring-2 ring-purple-500 ring-offset-1 dark:ring-offset-zinc-900 border-purple-400' : ''
                                            } ${
                                              cp.isCompleted
                                                ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/60 dark:border-emerald-900/40 text-zinc-600 dark:text-zinc-400'
                                                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 shadow-2xs'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                              {/* Drag Handle & Reorder Controls for Checkpoint */}
                                              <div className="flex items-center gap-0.5 text-zinc-400 shrink-0">
                                                <div
                                                  className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 cursor-grab active:cursor-grabbing rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                                  title="Drag to reorder checkpoint"
                                                >
                                                  <GripVertical className="w-3.5 h-3.5" />
                                                </div>
                                                <div className="flex flex-col -space-y-1">
                                                  <button
                                                    type="button"
                                                    disabled={cpIdx === 0}
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      moveMilestoneCheckpoint(kpiItem.id, cp.id, 'up');
                                                    }}
                                                    title="Move Checkpoint Up"
                                                    className="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 disabled:opacity-20 disabled:cursor-not-allowed rounded cursor-pointer"
                                                  >
                                                    <ChevronUp className="w-3 h-3" />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    disabled={cpIdx === checkpoints.length - 1}
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      moveMilestoneCheckpoint(kpiItem.id, cp.id, 'down');
                                                    }}
                                                    title="Move Checkpoint Down"
                                                    className="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 disabled:opacity-20 disabled:cursor-not-allowed rounded cursor-pointer"
                                                  >
                                                    <ChevronDown className="w-3 h-3" />
                                                  </button>
                                                </div>
                                              </div>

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
                                                onClick={() => handleOpenCheckpointModal(kpiItem.id, cp)}
                                                title="Edit checkpoint"
                                                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-0.5 rounded transition-colors cursor-pointer"
                                              >
                                                <Edit2 className="w-3 h-3" />
                                              </button>
                                              <button
                                                onClick={() =>
                                                  setCheckpointToDelete({
                                                    kpiId: kpiItem.id,
                                                    checkpoint: cp,
                                                    kpiTitle: kpiItem.name,
                                                  })
                                                }
                                                title="Delete checkpoint"
                                                className="text-zinc-400 hover:text-rose-600 p-0.5 rounded transition-colors cursor-pointer"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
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

              <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                {editingWorkingArea ? (
                  <button
                    type="button"
                    onClick={() => {
                      const toDel = editingWorkingArea;
                      const linked = milestones.filter(
                        (m) => m.workingAreaId === toDel.id || m.kpiId === toDel.id
                      );
                      setIsWorkingAreaModalOpen(false);
                      setWorkingAreaToDelete({
                        area: toDel,
                        linkedKpiCount: linked.length,
                      });
                    }}
                    className="px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsWorkingAreaModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm cursor-pointer transition-colors"
                  >
                    {editingWorkingArea ? 'Save Changes' : 'Create Working Area'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Level 2: KPI Modal */}
      {isKpiModalOpen && (() => {
        const activeWa = workingAreas.find((w) => w.id === activeWaForKpi);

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

                <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  {editingKpi ? (
                    <button
                      type="button"
                      onClick={() => {
                        const toDel = editingKpi;
                        setIsKpiModalOpen(false);
                        setKpiToDelete(toDel);
                      }}
                      className="px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  ) : (
                    <div />
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsKpiModalOpen(false)}
                      className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm cursor-pointer transition-colors"
                    >
                      {editingKpi ? 'Save Changes' : 'Create KPI'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Level 3: Checkpoint Modal */}
      {isCheckpointModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <ListTodo className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <span>{editingCheckpoint ? 'Edit Milestone Checkpoint' : 'Add Milestone Checkpoint'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCheckpointModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 text-sm p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3.5">
              {editingCheckpoint
                ? 'Update checkpoint deliverable details, target date, completion status, or reassign KPI.'
                : 'Create a verifiable milestone checkpoint and assign it to a specific KPI.'}
            </p>

            <form onSubmit={handleSaveCheckpoint} className="space-y-3.5">
              {/* KPI Selector (Grouped by Working Area) */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Target KPI <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={cpKpiId}
                  onChange={(e) => setCpKpiId(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                >
                  <option value="" disabled>-- Select Target KPI --</option>
                  {workingAreas.map((wa, waIdx) => {
                    const areaKpis = milestones.filter((m) => m.workingAreaId === wa.id || m.kpiId === wa.id);
                    return (
                      <optgroup key={wa.id} label={`Track ${waIdx + 1}: ${wa.name}`}>
                        {areaKpis.map((m, mIdx) => (
                          <option key={m.id} value={m.id}>
                            KPI {waIdx + 1}.{mIdx + 1}: {m.name}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>

              {/* Checkpoint Name */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Checkpoint Title / Verifiable Step <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={cpName}
                  onChange={(e) => setCpName(e.target.value)}
                  placeholder="e.g. Core ISA definition & pipeline specification finalized"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Target Date */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Target Completion Date
                </label>
                <input
                  type="date"
                  value={cpTargetDate}
                  onChange={(e) => setCpTargetDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Description & Deliverable Criteria
                </label>
                <textarea
                  rows={3}
                  value={cpDescription}
                  onChange={(e) => setCpDescription(e.target.value)}
                  placeholder="Specify the deliverable artifacts, test pass requirements, or verification criteria..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Completion Status Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="cpIsCompleted"
                  checked={cpIsCompleted}
                  onChange={(e) => setCpIsCompleted(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
                <label htmlFor="cpIsCompleted" className="text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  Mark as completed ({cpIsCompleted ? 'Advances KPI progress' : 'Pending completion'})
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                {editingCheckpoint ? (
                  <button
                    type="button"
                    onClick={() => {
                      const toDel = editingCheckpoint;
                      setIsCheckpointModalOpen(false);
                      setCheckpointToDelete({
                        kpiId: toDel.kpiId,
                        checkpoint: toDel.checkpoint,
                        kpiTitle: milestones.find((m) => m.id === toDel.kpiId)?.name,
                      });
                    }}
                    className="px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCheckpointModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-sm cursor-pointer transition-colors"
                  >
                    {editingCheckpoint ? 'Save Changes' : 'Add Checkpoint'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Checkpoint Confirmation Modal */}
      {checkpointToDelete && (
        <div
          className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setCheckpointToDelete(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-inner">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Delete Milestone Checkpoint?
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Are you sure you want to delete this checkpoint? This action cannot be undone and will update KPI progress.
                </p>

                {/* Checkpoint Details Card */}
                <div className="mt-3.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-white">
                    {checkpointToDelete.checkpoint.name}
                  </h4>
                  {checkpointToDelete.checkpoint.description && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                      {checkpointToDelete.checkpoint.description}
                    </p>
                  )}
                  {checkpointToDelete.kpiTitle && (
                    <div className="flex items-center gap-1.5 mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <Target className="w-3 h-3 text-purple-500 shrink-0" />
                      <span className="truncate">
                        KPI: <strong className="font-medium text-zinc-700 dark:text-zinc-300">{checkpointToDelete.kpiTitle}</strong>
                      </span>
                    </div>
                  )}
                  {checkpointToDelete.checkpoint.targetDate && (
                    <div className="flex items-center gap-1.5 mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
                      <span>
                        Target: {new Date(checkpointToDelete.checkpoint.targetDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setCheckpointToDelete(null)}
                className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteMilestoneCheckpoint(checkpointToDelete.kpiId, checkpointToDelete.checkpoint.id);
                  setCheckpointToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Checkpoint</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete KPI Confirmation Modal */}
      {kpiToDelete && (
        <div
          className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setKpiToDelete(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-inner">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Delete KPI?
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Are you sure you want to delete this KPI? This will permanently remove the KPI and all linked milestone checkpoints.
                </p>

                {/* KPI Details Card */}
                <div className="mt-3.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-white">
                    {kpiToDelete.name}
                  </h4>
                  {kpiToDelete.description && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                      {kpiToDelete.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {(() => {
                      const wa = workingAreas.find((w) => w.id === kpiToDelete.workingAreaId || w.id === kpiToDelete.kpiId);
                      return wa ? (
                        <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                          <Layers className="w-3 h-3 shrink-0" />
                          <span>{wa.name}</span>
                        </div>
                      ) : null;
                    })()}
                    <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                      <ListTodo className="w-3 h-3 text-zinc-400 shrink-0" />
                      <span>{kpiToDelete.checkpoints?.length || 0} checkpoint{kpiToDelete.checkpoints?.length === 1 ? '' : 's'}</span>
                    </div>
                    {kpiToDelete.targetDate && (
                      <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                        <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
                        <span>Target: {new Date(kpiToDelete.targetDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setKpiToDelete(null)}
                className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteMilestone(kpiToDelete.id);
                  setKpiToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete KPI</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Working Area Confirmation Modal */}
      {workingAreaToDelete && (
        <div
          className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setWorkingAreaToDelete(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-inner">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Delete Working Area?
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Are you sure you want to delete this working area? This will permanently remove the working area and all {workingAreaToDelete.linkedKpiCount} linked KPIs and their checkpoints.
                </p>

                {/* Working Area Details Card */}
                <div className="mt-3.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-white">
                    {workingAreaToDelete.area.name}
                  </h4>
                  {workingAreaToDelete.area.description && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                      {workingAreaToDelete.area.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {workingAreaToDelete.linkedKpiCount} linked KPI{workingAreaToDelete.linkedKpiCount === 1 ? '' : 's'} will be deleted
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setWorkingAreaToDelete(null)}
                className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteWorkingArea(workingAreaToDelete.area.id);
                  setWorkingAreaToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Working Area</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
