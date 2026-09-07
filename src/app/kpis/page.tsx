'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import {
  KPI,
  Milestone,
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
  Clock,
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
  HelpCircle
} from 'lucide-react';
import Link from 'next/link';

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
    toggleMilestoneComplete,
    deleteMilestone,
    getKPIProgress,
  } = useStore();

  const isPIOrAdmin = currentUser.role === 'pi' || currentUser.isAdministrator;

  // Modals
  const [isKpiModalOpen, setIsKpiModalOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState<KPI | null>(null);

  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [activeKpiForMilestone, setActiveKpiForMilestone] = useState<string>('');

  // KPI Form
  const [kpiName, setKpiName] = useState('');
  const [kpiDescription, setKpiDescription] = useState('');
  const [kpiTargetOutcome, setKpiTargetOutcome] = useState('');
  const [kpiUnit, setKpiUnit] = useState('');
  const [kpiOwnerId, setKpiOwnerId] = useState(currentUser.id);

  // Milestone Form
  const [msName, setMsName] = useState('');
  const [msDescription, setMsDescription] = useState('');
  const [msSchedule, setMsSchedule] = useState('');
  const [msKpiId, setMsKpiId] = useState('');
  const [msWorkingAreaId, setMsWorkingAreaId] = useState('');
  const [msTargetDate, setMsTargetDate] = useState('');
  const [msStatus, setMsStatus] = useState<MilestoneStatus>('upcoming');

  // KPI Modal open
  const handleOpenKpiModal = (kpi?: KPI) => {
    if (kpi) {
      setKpiName(kpi.name);
      setKpiDescription(kpi.description || '');
      setKpiTargetOutcome(kpi.targetOutcome);
      setKpiUnit(kpi.unit || '');
      setKpiOwnerId(kpi.ownerId || currentUser.id);
      setEditingKpi(kpi);
    } else {
      setKpiName('');
      setKpiDescription('');
      setKpiTargetOutcome('');
      setKpiUnit('Deliverables');
      setKpiOwnerId(currentUser.id);
      setEditingKpi(null);
    }
    setIsKpiModalOpen(true);
  };

  const handleSaveKpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kpiName.trim() || !kpiTargetOutcome.trim()) return;

    if (editingKpi) {
      updateKPI(editingKpi.id, {
        name: kpiName.trim(),
        description: kpiDescription.trim() || undefined,
        targetOutcome: kpiTargetOutcome.trim(),
        unit: kpiUnit.trim() || undefined,
        ownerId: kpiOwnerId,
      });
    } else {
      createKPI({
        name: kpiName.trim(),
        description: kpiDescription.trim() || undefined,
        targetOutcome: kpiTargetOutcome.trim(),
        unit: kpiUnit.trim() || undefined,
        ownerId: kpiOwnerId,
      });
    }
    setIsKpiModalOpen(false);
  };

  // Milestone Modal open
  const handleOpenMilestoneModal = (kpiId: string, ms?: Milestone) => {
    setActiveKpiForMilestone(kpiId);
    setMsKpiId(kpiId);

    // Auto-derive matching Working Area based on KPI index or explicit link
    const kpiIdx = kpis.findIndex((k) => k.id === kpiId);
    const matchedWa =
      (kpiIdx >= 0 && workingAreas[kpiIdx])
        ? workingAreas[kpiIdx]
        : workingAreas.find((w) => w.id === ms?.workingAreaId) || workingAreas[0];

    if (ms) {
      setMsName(ms.name);
      setMsDescription(ms.description || '');
      setMsSchedule(ms.schedule || '');
      setMsWorkingAreaId(ms.workingAreaId || matchedWa?.id || '');
      setMsTargetDate(ms.targetDate || '');
      setMsStatus(ms.status);
      setEditingMilestone(ms);
    } else {
      setMsName('');
      setMsDescription('');
      setMsSchedule('');
      setMsWorkingAreaId(matchedWa?.id || '');
      setMsTargetDate('');
      setMsStatus('upcoming');
      setEditingMilestone(null);
    }
    setIsMilestoneModalOpen(true);
  };

  const handleSaveMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msName.trim() || !msKpiId) return;

    if (editingMilestone) {
      updateMilestone(editingMilestone.id, {
        name: msName.trim(),
        description: msDescription.trim() || undefined,
        workingAreaId: msWorkingAreaId || undefined,
        ownerId: undefined, // Shared working area deliverable
        schedule: msSchedule.trim() || undefined,
        targetDate: msTargetDate || undefined,
        status: msStatus,
      });
    } else {
      createMilestone({
        kpiId: msKpiId,
        name: msName.trim(),
        description: msDescription.trim() || undefined,
        workingAreaId: msWorkingAreaId || undefined,
        ownerId: undefined, // Shared working area deliverable
        schedule: msSchedule.trim() || undefined,
        targetDate: msTargetDate || undefined,
        status: msStatus,
      });
    }
    setIsMilestoneModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6">
      <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                KPIs & Outcome Milestones
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                {kpis.length} Strategic Outcomes
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Connect high-level project targets directly to concrete verifiable checkpoints. KPI progress is automatically calculated from linked milestone completion.
            </p>
          </div>

          {isPIOrAdmin && (
            <button
              onClick={() => handleOpenKpiModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New KPI Outcome</span>
            </button>
          )}
        </div>

        {/* Notice on Transparent Calculation */}
        <div className="mb-6 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/60 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="text-zinc-700 dark:text-zinc-300">
              <strong className="text-zinc-900 dark:text-white">Milestone-driven progress:</strong> Every KPI progress bar is calculated in real time as <code className="bg-white dark:bg-zinc-800 px-1.5 py-0.5 rounded text-blue-600 dark:text-blue-400 font-mono font-bold">Completed ÷ Total Linked Milestones × 100</code>.
            </div>
          </div>
        </div>

        {/* KPI Cards Grid */}
        <div className="space-y-6">
          {kpis.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center">
              <Target className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">No KPIs defined yet</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                Define the project&apos;s overarching target outcomes and link checkpoints to measure progress.
              </p>
              {isPIOrAdmin && (
                <button
                  onClick={() => handleOpenKpiModal()}
                  className="mt-4 px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700"
                >
                  Create First KPI
                </button>
              )}
            </div>
          ) : (
            kpis.map((kpi) => {
              const progress = getKPIProgress(kpi.id);
              const linkedMilestones = milestones.filter((m) => m.kpiId === kpi.id);
              const owner = users.find((u) => u.id === kpi.ownerId);

              return (
                <div
                  key={kpi.id}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden"
                >
                  {/* Top KPI Card Banner */}
                  <div className="p-5 border-b border-zinc-100 dark:border-zinc-800/80">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      
                      {/* KPI Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${KPI_STATUS_CONFIG[progress.status].badgeClass}`}>
                            {KPI_STATUS_CONFIG[progress.status].label}
                          </span>
                          {kpi.unit && (
                            <span className="text-[10px] font-medium text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                              Unit: {kpi.unit}
                            </span>
                          )}
                        </div>

                        <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white leading-tight">
                          {kpi.name}
                        </h2>

                        {kpi.description && (
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                            {kpi.description}
                          </p>
                        )}

                        <div className="flex items-start gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 mt-2 bg-zinc-50 dark:bg-zinc-800/60 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700/60">
                          <Target className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                          <span><strong>Target Outcome:</strong> {kpi.targetOutcome}</span>
                        </div>

                        {/* Track Team Members working on this KPI */}
                        {(() => {
                          const kpiIdx = kpis.findIndex((k) => k.id === kpi.id);
                          const matchingWa = (kpiIdx >= 0 && workingAreas[kpiIdx]) ? workingAreas[kpiIdx] : workingAreas[0];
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

                      {/* Progress Gauge */}
                      <div className="w-full lg:w-72 bg-zinc-50 dark:bg-zinc-850 p-4 rounded-xl border border-zinc-100 dark:border-zinc-800 shrink-0">
                        <div className="flex items-baseline justify-between mb-1.5">
                          <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                            Overall Progress
                          </span>
                          <span className="text-lg font-extrabold text-blue-600 dark:text-blue-400">
                            {progress.total === 0 ? '0%' : `${progress.percentage}%`}
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-2.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 rounded-full ${
                              progress.percentage === 100
                                ? 'bg-emerald-500'
                                : progress.status === 'at_risk'
                                ? 'bg-amber-500'
                                : 'bg-blue-600'
                            }`}
                            style={{ width: `${progress.percentage}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1.5">
                          <span>{progress.completed} of {progress.total} milestones done</span>
                          {owner && <span className="truncate max-w-[100px]">Lead: {owner.name}</span>}
                        </div>
                      </div>

                      {/* Action Menu (PI only) */}
                      {isPIOrAdmin && (
                        <div className="flex items-center gap-1 shrink-0 self-start">
                          <button
                            onClick={() => handleOpenKpiModal(kpi)}
                            title="Edit KPI"
                            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete KPI "${kpi.name}" and all ${linkedMilestones.length} linked milestones?`)) {
                                deleteKPI(kpi.id);
                              }
                            }}
                            title="Delete KPI"
                            className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Linked Milestones Section */}
                  <div className="p-4 bg-zinc-50/50 dark:bg-zinc-950/40">
                    <div className="flex items-center justify-between mb-3 px-1">
                      <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Contributing Milestones ({linkedMilestones.length})</span>
                      </h3>

                      {isPIOrAdmin && (
                        <button
                          onClick={() => handleOpenMilestoneModal(kpi.id)}
                          className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Milestone Checkpoint</span>
                        </button>
                      )}
                    </div>

                    {linkedMilestones.length === 0 ? (
                      <div className="p-4 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl text-center text-xs text-zinc-400">
                        No milestones linked yet. Add milestones to track and calculate progress.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {linkedMilestones.map((ms) => {
                          const isCompleted = ms.status === 'completed';

                          return (
                            <div
                              key={ms.id}
                              className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                isCompleted
                                  ? 'bg-white/60 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800/60 opacity-80'
                                  : ms.status === 'blocked'
                                  ? 'bg-rose-50/30 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs'
                              }`}
                            >
                              <div className="flex items-start gap-3 flex-1 min-w-0">
                                {/* Completion Toggle */}
                                <button
                                  onClick={() => toggleMilestoneComplete(ms.id)}
                                  title={isCompleted ? 'Mark as incomplete' : 'Mark milestone completed'}
                                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                                    isCompleted
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-zinc-300 dark:border-zinc-600 hover:border-blue-500 text-transparent hover:text-zinc-400'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 fill-current" />
                                </button>

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4
                                      className={`text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 ${
                                        isCompleted ? 'line-through text-zinc-400' : ''
                                      }`}
                                    >
                                      {ms.name}
                                    </h4>
                                    <span className={`px-2 py-0.2 rounded text-[10px] font-semibold border ${MILESTONE_STATUS_CONFIG[ms.status].badgeClass}`}>
                                      {MILESTONE_STATUS_CONFIG[ms.status].label}
                                    </span>
                                  </div>

                                  {ms.description && (
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                                      {ms.description}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Schedule & Target Date */}
                              <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap text-xs">
                                {ms.schedule && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50/80 dark:bg-blue-950/40 px-2 py-0.5 rounded-md border border-blue-100 dark:border-blue-900/50">
                                    <Clock className="w-3 h-3 text-blue-500" />
                                    <span>{ms.schedule}</span>
                                  </span>
                                )}

                                {ms.targetDate && (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                                    <Calendar className="w-3 h-3 text-zinc-400" />
                                    <span>{ms.targetDate}</span>
                                  </span>
                                )}

                                {ms.status === 'blocked' && (
                                  <Link
                                    href={`/questions?milestoneId=${ms.id}&areaId=${ms.workingAreaId || ''}`}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/80 px-2 py-0.5 rounded-md hover:bg-rose-200 dark:hover:bg-rose-900/60 transition-colors border border-rose-200 dark:border-rose-800"
                                  >
                                    <HelpCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                                    <span>Resolve Blocker</span>
                                  </Link>
                                )}

                                {isPIOrAdmin && (
                                  <div className="flex items-center gap-0.5 ml-1">
                                    <button
                                      onClick={() => handleOpenMilestoneModal(kpi.id, ms)}
                                      title="Edit milestone"
                                      className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (confirm(`Delete milestone "${ms.name}"?`)) {
                                          deleteMilestone(ms.id);
                                        }
                                      }}
                                      title="Delete milestone"
                                      className="p-1 text-zinc-400 hover:text-rose-600"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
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

      {/* KPI Create / Edit Modal */}
      {isKpiModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              {editingKpi ? 'Edit Strategic KPI' : 'Create Strategic KPI'}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Define a high-level outcome. Checkpoint completion will automatically drive the progress metric.
            </p>

            <form onSubmit={handleSaveKpi} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  KPI Outcome Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={kpiName}
                  onChange={(e) => setKpiName(e.target.value)}
                  placeholder="e.g. Autonomous Shuttle Perception & Localization Precision"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Target Outcome Definition <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={kpiTargetOutcome}
                  onChange={(e) => setKpiTargetOutcome(e.target.value)}
                  placeholder="e.g. Full safety clearance and < 50ms total perception latency"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Deliverable Unit / Type
                  </label>
                  <input
                    type="text"
                    value={kpiUnit}
                    onChange={(e) => setKpiUnit(e.target.value)}
                    placeholder="e.g. Milestones, Deliverables, %"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Outcome Lead
                  </label>
                  <select
                    value={kpiOwnerId}
                    onChange={(e) => setKpiOwnerId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({ROLE_LABELS[u.role]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Description & Context
                </label>
                <textarea
                  rows={3}
                  value={kpiDescription}
                  onChange={(e) => setKpiDescription(e.target.value)}
                  placeholder="Detailed criteria, funding requirements, or research background..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsKpiModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  {editingKpi ? 'Save Changes' : 'Create KPI'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Milestone Modal */}
      {isMilestoneModalOpen && (() => {
        const activeKpi = kpis.find((k) => k.id === activeKpiForMilestone);
        const activeArea = workingAreas.find((w) => w.id === msWorkingAreaId);

        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
                {editingMilestone ? 'Edit Milestone Checkpoint' : 'Add Milestone Checkpoint'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3.5">
                Add a concrete checkpoint that directly feeds into the KPI&apos;s calculated progress.
              </p>

              {/* Read-Only Context Banner */}
              {activeKpi && (
                <div className="p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 rounded-xl mb-3.5">
                  <div className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">
                        Target KPI & Working Area
                      </div>
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                        {activeKpi.name}
                      </div>
                      {activeArea && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-medium">
                            <Tag className="w-3 h-3 text-blue-500" />
                            <span>{activeArea.name}</span>
                          </span>
                          <span className="text-zinc-400 dark:text-zinc-500">• Shared team milestone</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveMilestone} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Milestone Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={msName}
                    onChange={(e) => setMsName(e.target.value)}
                    placeholder="e.g. 3D Bounding Box Perception Pipeline Benchmark on Orin"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Timeline Schedule / Funding Stage
                    </label>
                    <span className="text-[10px] text-zinc-400">e.g. Year 1 (Stage 1)</span>
                  </div>
                  <input
                    type="text"
                    list="milestone-schedule-options"
                    value={msSchedule}
                    onChange={(e) => setMsSchedule(e.target.value)}
                    placeholder="e.g. Year 1 (Stage 1), Year 2 (Stage 1), Year 4 (Stage 2)..."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  <datalist id="milestone-schedule-options">
                    <option value="Year 1 (Stage 1)" />
                    <option value="Year 2 (Stage 1)" />
                    <option value="Year 3 (Stage 1)" />
                    <option value="Year 1 – Year 2 (Stage 1)" />
                    <option value="Year 2 – Year 3 (Stage 1)" />
                    <option value="Year 1 – Year 3 (Stage 1)" />
                    <option value="Year 3 – Year 4 (Stages 1 & 2)" />
                    <option value="Year 4 (Stage 2)" />
                    <option value="Year 5 (Stage 2)" />
                    <option value="Year 4 – Year 5 (Stage 2)" />
                    <option value="Year 3, Year 5 (Stages 1 & 2)" />
                  </datalist>

                  {/* Quick Select Preset Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="text-[10px] text-zinc-400 mr-0.5">Presets:</span>
                    {[
                      'Year 1 (Stage 1)',
                      'Year 2 (Stage 1)',
                      'Year 3 (Stage 1)',
                      'Year 1 – Year 2 (Stage 1)',
                      'Year 4 (Stage 2)',
                      'Year 5 (Stage 2)',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setMsSchedule(preset)}
                        className={`text-[10px] px-2 py-0.5 rounded-md border transition-all ${
                          msSchedule === preset
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 font-medium'
                            : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Status
                    </label>
                    <select
                      value={msStatus}
                      onChange={(e) => setMsStatus(e.target.value as MilestoneStatus)}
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
                      Target Date
                    </label>
                    <input
                      type="date"
                      value={msTargetDate}
                      onChange={(e) => setMsTargetDate(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Description / Success Criteria
                </label>
                <textarea
                  rows={3}
                  value={msDescription}
                  onChange={(e) => setMsDescription(e.target.value)}
                  placeholder="Specific test target, code repository branch, or deliverable..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsMilestoneModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  {editingMilestone ? 'Save Milestone' : 'Add Milestone'}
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
