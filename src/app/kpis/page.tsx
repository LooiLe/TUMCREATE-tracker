'use client';

import React, { useState, useMemo } from 'react';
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
  ROLE_LABELS,
  UserRole,
  User,
  AVAILABILITY_LABELS,
  ACTION_STATUS_CONFIG,
  ActionItem,
  PRIORITY_CONFIG,
  ActionPriority,
  ActionStatus,
  ActionCategory,
  NonResearchSubCategory,
  NON_RESEARCH_SUBCATEGORY_CONFIG,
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
  CheckSquare,
  CheckSquare2,
  Clock,
  ArrowRight,
  ListTodo,
  Search,
  GripVertical,
  ChevronUp,
  X,
  ExternalLink,
  RotateCcw,
  AlertOctagon,
  ArrowUp,
  Minus,
  ArrowDown,
  FlaskConical,
  Briefcase,
  Mail,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/common/Toast';

const ROLE_ORDER: UserRole[] = [
  'pi',
  'research_fellow',
  'research_engineer',
  'research_associate',
  'research_assistant',
  'intern',
];

export default function KPIsPage() {
  const {
    kpis,
    milestones,
    workingAreas,
    users,
    currentUser,
    actions,
    updateAction,
    deleteAction,
    completeAction,
    reopenAction,
    getCheckpointActionProgress,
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
  const toast = useToast();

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

  // Expanded Checkpoint Actions Drawer State
  const [expandedCpActions, setExpandedCpActions] = useState<Record<string, boolean>>({});

  const toggleCpActions = (cpId: string) => {
    setExpandedCpActions((prev) => ({
      ...prev,
      [cpId]: !prev[cpId],
    }));
  };

  // Priority and status badge renderers (matching Actions page)
  const renderPriorityBadge = (priority?: ActionPriority) => {
    if (!priority) return null;
    const config = PRIORITY_CONFIG[priority];
    if (!config) return null;
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${config.badgeClass}`}
      >
        {priority === 'urgent' && <AlertOctagon className="w-3 h-3 text-red-500" />}
        {priority === 'high' && <ArrowUp className="w-3 h-3 text-orange-500" />}
        {priority === 'medium' && <Minus className="w-3 h-3 text-blue-500" />}
        {priority === 'low' && <ArrowDown className="w-3 h-3 text-zinc-400" />}
        <span>{config.label}</span>
      </span>
    );
  };

  const renderStatusBadge = (status: ActionStatus) => {
    const config = ACTION_STATUS_CONFIG[status] || ACTION_STATUS_CONFIG.todo;
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${config.badgeClass}`}
      >
        {status === 'completed' && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
        {status === 'in_progress' && <Clock className="w-3 h-3 text-blue-500" />}
        {status === 'blocked' && <AlertTriangle className="w-3 h-3 text-rose-500" />}
        {status === 'todo' && <Clock className="w-3 h-3 text-zinc-400" />}
        {status === 'expired' && <AlertOctagon className="w-3 h-3 text-red-500" />}
        <span>{config.label}</span>
      </span>
    );
  };

  const isOverdue = (dueDate?: string) => {
    if (!dueDate) return false;
    const today = new Date().toISOString().split('T')[0];
    return dueDate < today;
  };

  const isPIOrAdmin = currentUser?.role === 'pi' || currentUser?.isAdministrator;

  // Completion Modal State
  const [completingAction, setCompletingAction] = useState<ActionItem | null>(null);
  const [completionNote, setCompletionNote] = useState('');
  const [completionOutput, setCompletionOutput] = useState('');

  // Action Detail Modal State
  const [selectedActionForDetail, setSelectedActionForDetail] = useState<ActionItem | null>(null);

  // Action Deletion Confirmation Modal State
  const [actionToDelete, setActionToDelete] = useState<ActionItem | null>(null);

  // Edit Action Modal State
  const [isEditActionModalOpen, setIsEditActionModalOpen] = useState(false);
  const [editingAction, setEditingAction] = useState<ActionItem | null>(null);

  // Action Form State (matching Actions page)
  const [formTitle, setFormTitle] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formOwnerId, setFormOwnerId] = useState(currentUser?.id || '');
  const [formCategory, setFormCategory] = useState<ActionCategory>('research');
  const [formSubCategory, setFormSubCategory] = useState<NonResearchSubCategory>('General');
  const [formWorkingAreaId, setFormWorkingAreaId] = useState(workingAreas[0]?.id || 'wa_1');
  const [formPriority, setFormPriority] = useState<ActionPriority>('medium');
  const [formStatus, setFormStatus] = useState<ActionStatus>('todo');
  const [formDueDate, setFormDueDate] = useState('');
  const [formCompletionComment, setFormCompletionComment] = useState('');
  const [formCompletionOutput, setFormCompletionOutput] = useState('');
  const [formMilestoneId, setFormMilestoneId] = useState('');
  const [formCheckpointId, setFormCheckpointId] = useState('');
  const [formContributionPercentage, setFormContributionPercentage] = useState<number | ''>('');
  const [formEmailAlert, setFormEmailAlert] = useState(true);

  // Open Edit Modal (Supports active and completed actions)
  const handleOpenEditModal = (action: ActionItem) => {
    if (!isPIOrAdmin && action.ownerId !== currentUser?.id) {
      toast.warning('Permission denied', 'You can only edit actions assigned to you.');
      return;
    }
    setFormTitle(action.title);
    setFormNotes(action.notes || '');
    setFormOwnerId(action.ownerId);
    setFormCategory(action.category || 'research');
    setFormSubCategory(action.subCategory || 'General');
    setFormWorkingAreaId(action.workingAreaId || workingAreas[0]?.id || 'wa_1');
    setFormPriority(action.priority);
    setFormStatus(action.status);
    setFormDueDate(action.dueDate || '');
    setFormCompletionComment(action.completionComment || '');
    setFormCompletionOutput(action.completionOutput || '');
    setFormEmailAlert(true);

    let initialMilestoneId = action.milestoneId || '';
    if (!initialMilestoneId && action.checkpointId) {
      const parentMs = milestones.find((m) =>
        m.checkpoints?.some((cp) => cp.id === action.checkpointId)
      );
      if (parentMs) {
        initialMilestoneId = parentMs.id;
      }
    }
    setFormMilestoneId(initialMilestoneId);
    setFormCheckpointId(action.checkpointId || '');
    setFormContributionPercentage(action.contributionPercentage !== undefined ? action.contributionPercentage : '');

    setEditingAction(action);
    setIsEditActionModalOpen(true);
  };

  // Checkpoint assignment helpers (Filtered strictly by selected Working Area)
  const availableMilestonesForAction = useMemo(() => {
    if (!formWorkingAreaId) return [];
    return milestones.filter(
      (m) => m.workingAreaId === formWorkingAreaId || m.kpiId === formWorkingAreaId
    );
  }, [milestones, formWorkingAreaId]);

  const selectedMilestoneObjForAction = useMemo(() => {
    return availableMilestonesForAction.find((m) => m.id === formMilestoneId);
  }, [availableMilestonesForAction, formMilestoneId]);

  const availableCheckpointsForAction = useMemo(() => {
    return selectedMilestoneObjForAction?.checkpoints || [];
  }, [selectedMilestoneObjForAction]);

  const checkpointAllocationStats = useMemo(() => {
    if (!formCheckpointId) return null;
    const otherActions = actions.filter(
      (a) => a.checkpointId === formCheckpointId && (!editingAction || a.id !== editingAction.id)
    );
    const otherTotal = otherActions.reduce((sum, a) => sum + (Number(a.contributionPercentage) || 0), 0);
    const currentVal = Number(formContributionPercentage) || 0;
    const grandTotal = otherTotal + currentVal;
    return {
      otherTotal,
      otherActionsCount: otherActions.length,
      grandTotal,
      isExceeded: grandTotal > 100,
    };
  }, [actions, formCheckpointId, formContributionPercentage, editingAction]);

  // Group and sort owners by role hierarchy and name for action modal
  const groupedOwnersByRole = useMemo(() => {
    const candidateUsers = users.filter((u) => !u.isResigned || u.id === formOwnerId);

    const groups: { key: string; label: string; members: User[] }[] = ROLE_ORDER.map((role) => {
      const roleMembers = candidateUsers
        .filter((u) => u.role === role)
        .sort((a, b) => a.name.localeCompare(b.name));
      return {
        key: role,
        label: ROLE_LABELS[role] || role,
        members: roleMembers,
      };
    }).filter((group) => group.members.length > 0);

    const otherMembers = candidateUsers
      .filter((u) => !ROLE_ORDER.includes(u.role))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (otherMembers.length > 0) {
      groups.push({
        key: 'other',
        label: 'Other Roles',
        members: otherMembers,
      });
    }

    return groups;
  }, [users, formOwnerId]);

  const handleSaveAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      toast.warning('Missing Title', 'Please enter an action title');
      return;
    }
    if (!editingAction) return;

    const isNonResearch = formCategory === 'non_research';
    const numPercent =
      formContributionPercentage === ''
        ? undefined
        : Math.min(100, Math.max(1, Number(formContributionPercentage)));

    const shouldSendEmailAlert = isPIOrAdmin && formOwnerId !== currentUser?.id && formEmailAlert;

    updateAction(
      editingAction.id,
      {
        title: formTitle.trim(),
        notes: formNotes.trim() || undefined,
        ownerId: formOwnerId,
        category: formCategory,
        subCategory: isNonResearch ? formSubCategory : undefined,
        workingAreaId: isNonResearch ? undefined : formWorkingAreaId,
        priority: formPriority,
        status: formStatus,
        dueDate: formDueDate || undefined,
        checkpointId: formCheckpointId || undefined,
        milestoneId: formMilestoneId || undefined,
        contributionPercentage: numPercent,
        completionComment: formStatus === 'completed' ? formCompletionComment.trim() || undefined : undefined,
        completionOutput: formStatus === 'completed' ? formCompletionOutput.trim() || undefined : undefined,
      },
      { sendEmailAlert: shouldSendEmailAlert }
    );

    setIsEditActionModalOpen(false);
    setEditingAction(null);
  };

  const handleInitiateCompletion = (action: ActionItem) => {
    if (action.status === 'completed') {
      if (isPIOrAdmin || action.ownerId === currentUser?.id) {
        reopenAction(action.id);
        toast.info('Action reopened', `"${action.title}" is now back in To-Do`);
      } else {
        toast.warning('Permission denied', 'Only the action owner, PI, or an administrator can reopen this action.');
      }
      return;
    }
    if (action.ownerId !== currentUser?.id && !isPIOrAdmin) {
      const ownerName = users.find((u) => u.id === action.ownerId)?.name || 'the assigned member';
      toast.warning('Permission denied', `Only ${ownerName} (the assigned owner) can mark this action as completed.`);
      return;
    }
    setCompletingAction(action);
    setCompletionNote('');
    setCompletionOutput('');
  };

  const handleConfirmCompletion = (withNote: boolean) => {
    if (!completingAction) return;
    if (withNote) {
      completeAction(completingAction.id, completionNote, completionOutput);
    } else {
      completeAction(completingAction.id);
    }
    setCompletingAction(null);
    setCompletionNote('');
    setCompletionOutput('');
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
                                      Progress updates dynamically from contributing actions or manual toggle
                                    </span>
                                  </div>

                                  {/* Checkpoint Items */}
                                  {checkpoints.length === 0 ? (
                                    <div className="p-3 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg text-center text-xs text-zinc-400">
                                      No checkpoints added yet. Add a checkpoint below to begin tracking verifiable steps.
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
                                      {checkpoints.map((cp, cpIdx) => {
                                        const isCpDragging = draggingCpId === cp.id;
                                        const isCpDragOver = dragOverCpId === cp.id;
                                        const progress = getCheckpointActionProgress(cp.id);
                                        const isManuallyCompleted = cp.isCompleted;
                                        const effectiveProgress = isManuallyCompleted ? 100 : progress.progressPercentage;
                                        const isFullyDone = effectiveProgress === 100;
                                        const isCpExpanded = !!expandedCpActions[cp.id];
                                        const hasLinkedActions = progress.linkedActions.length > 0;

                                        return (
                                          <div key={cp.id} className="space-y-1.5">
                                            <div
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
                                                isFullyDone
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
                                                  title={isFullyDone ? 'Mark incomplete' : 'Mark checkpoint complete'}
                                                  className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                                                    isFullyDone
                                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                                      : 'border-zinc-300 dark:border-zinc-600 hover:border-emerald-500 bg-white dark:bg-zinc-800'
                                                  }`}
                                                >
                                                  {isFullyDone && <CheckCircle2 className="w-3 h-3 fill-current" />}
                                                </button>

                                                <span
                                                  className={`truncate ${
                                                    isFullyDone ? 'line-through text-zinc-400 dark:text-zinc-500 font-normal' : 'font-medium'
                                                  }`}
                                                >
                                                  {cp.name}
                                                </span>
                                              </div>

                                              <div className="flex items-center gap-2 shrink-0">
                                                {/* Unified Checkpoint Progress Pill (clickable when linked actions exist) */}
                                                {hasLinkedActions ? (
                                                  <button
                                                    type="button"
                                                    onClick={() => toggleCpActions(cp.id)}
                                                    title={`${progress.linkedActions.length} action(s) linked (${progress.completedPercentage}% of ${progress.totalAllocated}% completed). Click to ${isCpExpanded ? 'hide' : 'view'} contributing actions.`}
                                                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs transition-all cursor-pointer ${
                                                      isCpExpanded
                                                        ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-700/80 text-purple-900 dark:text-purple-200 shadow-2xs'
                                                        : 'bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200/70 dark:hover:bg-zinc-700/60 border-zinc-200 dark:border-zinc-700/60 text-zinc-700 dark:text-zinc-300'
                                                    }`}
                                                  >
                                                    <div className="w-12 h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                                                      <div
                                                        className={`h-full transition-all duration-300 rounded-full ${
                                                          isFullyDone
                                                            ? 'bg-emerald-500'
                                                            : effectiveProgress > 0
                                                            ? 'bg-blue-600 dark:bg-blue-500'
                                                            : 'bg-transparent'
                                                        }`}
                                                        style={{ width: `${effectiveProgress}%` }}
                                                      />
                                                    </div>
                                                    <span
                                                      className={`text-[11px] font-bold ${
                                                        isFullyDone
                                                          ? 'text-emerald-600 dark:text-emerald-400'
                                                          : effectiveProgress > 0
                                                          ? 'text-blue-600 dark:text-blue-400'
                                                          : 'text-zinc-400 dark:text-zinc-500'
                                                      }`}
                                                    >
                                                      {effectiveProgress}%
                                                    </span>
                                                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-medium flex items-center gap-0.5 ml-0.5">
                                                      <span>({progress.linkedActions.length})</span>
                                                      {isCpExpanded ? (
                                                        <ChevronUp className="w-2.5 h-2.5 text-zinc-500 dark:text-zinc-400" />
                                                      ) : (
                                                        <ChevronDown className="w-2.5 h-2.5 text-zinc-400 dark:text-zinc-500" />
                                                      )}
                                                    </span>
                                                  </button>
                                                ) : (
                                                  <div
                                                    className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700/60"
                                                    title={
                                                      isManuallyCompleted
                                                        ? 'Checkpoint marked manually complete (100%)'
                                                        : 'Checkpoint incomplete (0%) - link actions or toggle checkbox'
                                                    }
                                                  >
                                                    <div className="w-12 h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                                                      <div
                                                        className={`h-full transition-all duration-300 rounded-full ${
                                                          isFullyDone
                                                            ? 'bg-emerald-500'
                                                            : effectiveProgress > 0
                                                            ? 'bg-blue-600 dark:bg-blue-500'
                                                            : 'bg-transparent'
                                                        }`}
                                                        style={{ width: `${effectiveProgress}%` }}
                                                      />
                                                    </div>
                                                    <span
                                                      className={`text-[11px] font-bold ${
                                                        isFullyDone
                                                          ? 'text-emerald-600 dark:text-emerald-400'
                                                          : effectiveProgress > 0
                                                          ? 'text-blue-600 dark:text-blue-400'
                                                          : 'text-zinc-400 dark:text-zinc-500'
                                                      }`}
                                                    >
                                                      {effectiveProgress}%
                                                    </span>
                                                  </div>
                                                )}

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

                                            {/* Contributing Actions Drawer */}
                                            {isCpExpanded && hasLinkedActions && (
                                              <div className="ml-6 pl-3 border-l-2 border-purple-300 dark:border-purple-800 space-y-1.5 py-1">
                                                <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 px-1">
                                                  <span className="font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                                                    <ListTodo className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                                                    <span>Actions Contributing to this Checkpoint ({progress.linkedActions.length})</span>
                                                  </span>
                                                  <span className="text-[10px] text-zinc-400">
                                                    Weight: <span className="font-bold text-zinc-600 dark:text-zinc-300">{progress.completedPercentage}%</span> / {progress.totalAllocated}% completed
                                                  </span>
                                                </div>

                                                <div className="space-y-1">
                                                  {progress.linkedActions.map((act) => {
                                                    const actOwner = users.find((u) => u.id === act.ownerId);
                                                    const actStatus = ACTION_STATUS_CONFIG[act.status] || ACTION_STATUS_CONFIG.todo;
                                                    const isActDone = act.status === 'completed';

                                                    return (
                                                      <div
                                                        key={act.id}
                                                        onClick={() => {
                                                          setSelectedActionForDetail(act);
                                                        }}
                                                        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer hover:shadow-2xs ${
                                                          isActDone
                                                            ? 'bg-emerald-50/50 hover:bg-emerald-100/50 dark:bg-emerald-950/20 dark:hover:bg-emerald-900/30 border-emerald-200/60 dark:border-emerald-900/40 text-zinc-700 dark:text-zinc-300'
                                                            : 'bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-850 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
                                                        }`}
                                                        title={`Click to view & edit "${act.title}"`}
                                                      >
                                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                                          {isActDone ? (
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                                          ) : (
                                                            <div className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-zinc-600 shrink-0 flex items-center justify-center">
                                                              <div className="w-1.5 h-1.5 rounded-full bg-transparent" />
                                                            </div>
                                                          )}
                                                          <span className="font-medium hover:underline hover:text-purple-600 dark:hover:text-purple-400 truncate">
                                                            {act.title}
                                                          </span>
                                                        </div>

                                                        <div className="flex items-center gap-2 shrink-0">
                                                          {/* Contribution % Weight pill */}
                                                          <span
                                                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                                                              isActDone
                                                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                                                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
                                                            }`}
                                                            title={
                                                              isActDone
                                                                ? `Contributes ${act.contributionPercentage || 0}% (completed & added to checkpoint)`
                                                                : `Will contribute ${act.contributionPercentage || 0}% once completed`
                                                            }
                                                          >
                                                            +{act.contributionPercentage || 0}% {isActDone ? 'applied' : 'pending'}
                                                          </span>

                                                          {/* Owner */}
                                                          {actOwner && (
                                                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                                                              <UserIcon className="w-2.5 h-2.5" />
                                                              <span className="truncate max-w-[80px]">{actOwner.name}</span>
                                                            </span>
                                                          )}

                                                          {/* Status pill */}
                                                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${actStatus.badgeClass}`}>
                                                            {actStatus.label}
                                                          </span>

                                                          <span
                                                            title="Click to view & edit details"
                                                            className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                                                          >
                                                            <ArrowRight className="w-3 h-3" />
                                                          </span>
                                                        </div>
                                                      </div>
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            )}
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

      {/* Action Detail Modal (Matching Actions Page Format) */}
      {selectedActionForDetail && (() => {
        const owner = users.find((u) => u.id === selectedActionForDetail.ownerId);
        const creator = users.find((u) => u.id === selectedActionForDetail.createdBy);
        const completedByUser = selectedActionForDetail.completedBy
          ? users.find((u) => u.id === selectedActionForDetail.completedBy)
          : null;
        const area = workingAreas.find((w) => w.id === selectedActionForDetail.workingAreaId);
        const canEdit = isPIOrAdmin || selectedActionForDetail.ownerId === currentUser?.id;
        const overdue = isOverdue(selectedActionForDetail.dueDate) && selectedActionForDetail.status !== 'completed';

        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-xl w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
              
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex flex-wrap items-center gap-2">
                  {renderPriorityBadge(selectedActionForDetail.priority)}
                  {renderStatusBadge(selectedActionForDetail.status)}
                  {selectedActionForDetail.category === 'non_research' ? (
                    <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md ${
                      NON_RESEARCH_SUBCATEGORY_CONFIG[selectedActionForDetail.subCategory || 'General'].badgeClass
                    }`}>
                      <Briefcase className="w-3 h-3" />
                      <span>Non-Research · {selectedActionForDetail.subCategory || 'General'}</span>
                    </span>
                  ) : area ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                      <FlaskConical className="w-3 h-3 text-blue-500" />
                      <span>{area.name}</span>
                    </span>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedActionForDetail(null)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Title & Date */}
              <div className="mt-4">
                <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white leading-snug">
                  {selectedActionForDetail.title}
                </h2>

                {selectedActionForDetail.dueDate && (
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 mt-1.5">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                    <span className={overdue ? 'text-rose-600 font-semibold' : ''}>
                      {overdue ? `Overdue (${selectedActionForDetail.dueDate})` : `Due ${selectedActionForDetail.dueDate}`}
                    </span>
                  </div>
                )}
              </div>

              {/* Metadata Info Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 p-3 bg-zinc-50 dark:bg-zinc-850/60 rounded-xl border border-zinc-100 dark:border-zinc-800 text-xs">
                <div>
                  <div className="text-[11px] text-zinc-400 font-semibold uppercase">Assigned Owner</div>
                  {owner ? (
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold overflow-hidden">
                        {owner.avatarUrl ? (
                          <img src={owner.avatarUrl} alt={owner.name} className="w-full h-full object-cover" />
                        ) : (
                          owner.name.charAt(0)
                        )}
                      </div>
                      <div>
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">{owner.name}</span>
                        <span className="text-[11px] text-zinc-400 ml-1">({ROLE_LABELS[owner.role]})</span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-zinc-500 mt-1 block">Unassigned</span>
                  )}
                </div>

                <div>
                  <div className="text-[11px] text-zinc-400 font-semibold uppercase">Category / Area</div>
                  <div className="mt-1 text-zinc-700 dark:text-zinc-300 font-medium">
                    {selectedActionForDetail.category === 'non_research'
                      ? `Non-Research (${selectedActionForDetail.subCategory || 'General'})`
                      : (area?.name || 'Research Area')} {creator ? `· by ${creator.name}` : ''}
                  </div>
                </div>
              </div>

              {/* Checkpoint Assignment & Contribution Box */}
              {selectedActionForDetail.checkpointId && (() => {
                const linkedMilestone = milestones.find((m) =>
                  m.checkpoints?.some((cp) => cp.id === selectedActionForDetail.checkpointId)
                );
                const linkedCp = linkedMilestone?.checkpoints?.find(
                  (cp) => cp.id === selectedActionForDetail.checkpointId
                );
                const percent = selectedActionForDetail.contributionPercentage ?? 0;

                return (
                  <div className="mt-4 p-3.5 bg-purple-50/60 dark:bg-purple-950/20 rounded-xl border border-purple-200/70 dark:border-purple-900/50 text-xs">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5 font-bold text-purple-950 dark:text-purple-200 uppercase tracking-wider text-[11px]">
                        <Target className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                        <span>Milestone Checkpoint Impact</span>
                      </div>
                      <span className="font-extrabold text-xs text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 rounded-md">
                        {percent}% Contribution
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm">
                        {linkedCp?.name || 'Milestone Checkpoint'}
                      </div>
                      {linkedMilestone && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Milestone: <span className="font-medium text-zinc-700 dark:text-zinc-300">{linkedMilestone.name}</span>
                        </div>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3">
                      <div className="w-full bg-purple-100 dark:bg-purple-900/40 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-purple-600 dark:bg-purple-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-zinc-400 mt-1">
                        <span>Target: {linkedCp?.targetDate || 'No date set'}</span>
                        <span className={linkedCp?.isCompleted ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                          {linkedCp?.isCompleted ? '✓ Checkpoint Completed' : 'Pending Completion'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Context Notes */}
              {selectedActionForDetail.notes && (
                <div className="mt-4">
                  <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    Notes & Supporting Context
                  </div>
                  <div className="p-3 bg-white dark:bg-zinc-800/60 rounded-xl border border-zinc-200/70 dark:border-zinc-700/70 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {selectedActionForDetail.notes}
                  </div>
                </div>
              )}

              {/* Completed Details (Progress Comment & Deliverable Output) */}
              {selectedActionForDetail.status === 'completed' && (
                <div className="mt-4 p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40 text-xs space-y-2">
                  <div className="flex items-center justify-between font-semibold text-emerald-800 dark:text-emerald-300">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Completed {selectedActionForDetail.completedAt ? new Date(selectedActionForDetail.completedAt).toLocaleDateString() : ''}</span>
                    </div>
                    {completedByUser && (
                      <span className="text-[11px] text-emerald-700/80 font-normal">
                        by {completedByUser.name}
                      </span>
                    )}
                  </div>

                  {selectedActionForDetail.completionComment && (
                    <div>
                      <div className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200 uppercase tracking-wider mb-0.5">
                        Final Progress Note:
                      </div>
                      <p className="text-zinc-800 dark:text-zinc-200 italic leading-relaxed">
                        &ldquo;{selectedActionForDetail.completionComment}&rdquo;
                      </p>
                    </div>
                  )}

                  {selectedActionForDetail.completionOutput && (
                    <div className="pt-2 border-t border-emerald-200/50 dark:border-emerald-900/30 flex items-start gap-1.5">
                      <span className="font-bold text-emerald-900 dark:text-emerald-200 shrink-0">Output / Deliverable:</span>
                      <span className="text-zinc-800 dark:text-zinc-200 break-all">{selectedActionForDetail.completionOutput}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Footer Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  {selectedActionForDetail.status === 'completed' && (isPIOrAdmin || selectedActionForDetail.ownerId === currentUser?.id) && (
                    <button
                      type="button"
                      onClick={() => {
                        reopenAction(selectedActionForDetail.id);
                        setSelectedActionForDetail(null);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reopen Action</span>
                    </button>
                  )}

                  {selectedActionForDetail.status !== 'completed' && (selectedActionForDetail.ownerId === currentUser?.id || isPIOrAdmin) && (
                    <button
                      type="button"
                      onClick={() => {
                        const act = selectedActionForDetail;
                        setSelectedActionForDetail(null);
                        handleInitiateCompletion(act);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Completed</span>
                    </button>
                  )}

                  {selectedActionForDetail.status === 'expired' && canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        updateAction(selectedActionForDetail.id, { status: 'in_progress', dueDate: '' });
                        setSelectedActionForDetail((prev) => (prev ? { ...prev, status: 'in_progress', dueDate: undefined } : null));
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Resume Action</span>
                    </button>
                  )}

                  {selectedActionForDetail.status !== 'completed' && selectedActionForDetail.status !== 'expired' && isOverdue(selectedActionForDetail.dueDate) && canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        updateAction(selectedActionForDetail.id, { status: 'expired' });
                        setSelectedActionForDetail((prev) => (prev ? { ...prev, status: 'expired' } : null));
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <AlertOctagon className="w-3.5 h-3.5" />
                      <span>Mark as Expired</span>
                    </button>
                  )}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        const act = selectedActionForDetail;
                        setSelectedActionForDetail(null);
                        handleOpenEditModal(act);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        const act = selectedActionForDetail;
                        setSelectedActionForDetail(null);
                        setActionToDelete(act);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedActionForDetail(null)}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-xl ml-auto cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Edit Action Modal (Matching Actions Page Format) */}
      {isEditActionModalOpen && editingAction && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              Edit Action
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Update details, priority, working area, or assignees.
            </p>

            <form onSubmit={handleSaveAction} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Action Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Resolve CAN bus packet drop at 100Hz"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Action Category Selector */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Action Category <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700">
                  <button
                    type="button"
                    onClick={() => setFormCategory('research')}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      formCategory === 'research'
                        ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Research Action</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormCategory('non_research')}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      formCategory === 'non_research'
                        ? 'bg-white dark:bg-zinc-900 text-purple-600 dark:text-purple-400 shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Non-Research Action</span>
                  </button>
                </div>
              </div>

              {formCategory === 'research' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Owner <span className="text-red-500">*</span>
                      {!isPIOrAdmin && <span className="text-zinc-400 font-normal ml-1">(Assigned to you)</span>}
                    </label>
                    {isPIOrAdmin ? (
                      <select
                        value={formOwnerId}
                        onChange={(e) => setFormOwnerId(e.target.value)}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        {groupedOwnersByRole.map((group) => (
                          <optgroup key={group.key} label={group.label}>
                            {group.members.map((u) => {
                              const statusSuffix =
                                u.availabilityStatus && u.availabilityStatus !== 'active'
                                  ? ` (${AVAILABILITY_LABELS[u.availabilityStatus]?.label || u.availabilityStatus})`
                                  : '';
                              const resignedSuffix = u.isResigned ? ' (Alumni)' : '';
                              return (
                                <option key={u.id} value={u.id}>
                                  {u.name}{resignedSuffix}{statusSuffix}
                                </option>
                              );
                            })}
                          </optgroup>
                        ))}
                      </select>
                    ) : (
                      <div className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200 font-medium">
                        {currentUser?.name} ({currentUser?.role ? ROLE_LABELS[currentUser.role] : 'Member'})
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Working Area <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formWorkingAreaId}
                      onChange={(e) => {
                        const newAreaId = e.target.value;
                        setFormWorkingAreaId(newAreaId);
                        const currentMs = milestones.find((m) => m.id === formMilestoneId);
                        if (currentMs && currentMs.workingAreaId !== newAreaId && currentMs.kpiId !== newAreaId) {
                          setFormMilestoneId('');
                          setFormCheckpointId('');
                          setFormContributionPercentage('');
                        }
                      }}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      {workingAreas.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Owner <span className="text-red-500">*</span>
                      {!isPIOrAdmin && <span className="text-zinc-400 font-normal ml-1">(Assigned to you)</span>}
                    </label>
                    {isPIOrAdmin ? (
                      <select
                        value={formOwnerId}
                        onChange={(e) => setFormOwnerId(e.target.value)}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        {groupedOwnersByRole.map((group) => (
                          <optgroup key={group.key} label={group.label}>
                            {group.members.map((u) => {
                              const statusSuffix =
                                u.availabilityStatus && u.availabilityStatus !== 'active'
                                  ? ` (${AVAILABILITY_LABELS[u.availabilityStatus]?.label || u.availabilityStatus})`
                                  : '';
                              const resignedSuffix = u.isResigned ? ' (Alumni)' : '';
                              return (
                                <option key={u.id} value={u.id}>
                                  {u.name}{resignedSuffix}{statusSuffix}
                                </option>
                              );
                            })}
                          </optgroup>
                        ))}
                      </select>
                    ) : (
                      <div className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200 font-medium">
                        {currentUser?.name} ({currentUser?.role ? ROLE_LABELS[currentUser.role] : 'Member'})
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Sub-Category <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['General', 'Activity', 'Collaboration'] as NonResearchSubCategory[]).map((sub) => {
                        const isSelected = formSubCategory === sub;
                        return (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => setFormSubCategory(sub)}
                            className={`py-2 px-3 text-xs font-semibold rounded-lg border text-center transition-all cursor-pointer flex items-center justify-center ${
                              isSelected
                                ? sub === 'General'
                                ? 'bg-slate-100 dark:bg-slate-800 border-slate-400 dark:border-slate-500 text-slate-900 dark:text-white shadow-xs ring-1 ring-slate-400'
                                : sub === 'Activity'
                                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-600 text-amber-900 dark:text-amber-200 shadow-xs ring-1 ring-amber-400'
                                : 'bg-purple-50 dark:bg-purple-950/50 border-purple-400 dark:border-purple-600 text-purple-900 dark:text-purple-200 shadow-xs ring-1 ring-purple-400'
                                : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300'
                            }`}
                          >
                            <span>{sub}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Priority <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as ActionPriority)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Status <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as ActionStatus)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="blocked">Blocked</option>
                    <option value="completed">Completed</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Due Date
                    </label>
                    {formDueDate && (
                      <button
                        type="button"
                        onClick={() => setFormDueDate('')}
                        className="text-[10px] text-zinc-400 hover:text-red-500 font-medium transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Checkpoint & Contribution Assignment (Admin/PI Feature) */}
              {isPIOrAdmin ? (
                <div className="p-3.5 bg-zinc-50 dark:bg-zinc-850/60 rounded-xl border border-zinc-200 dark:border-zinc-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-200 uppercase tracking-wider">
                        Checkpoint & Contribution (Admin)
                      </span>
                    </div>
                    {formCheckpointId && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormCheckpointId('');
                          setFormMilestoneId('');
                          setFormContributionPercentage('');
                        }}
                        className="text-[10px] font-medium text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        Unassign Checkpoint
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Milestone Selector (Filtered by Working Area) */}
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Milestone / KPI
                      </label>
                      <select
                        value={formMilestoneId}
                        onChange={(e) => {
                          const msId = e.target.value;
                          setFormMilestoneId(msId);
                          const msObj = milestones.find((m) => m.id === msId);
                          if (!msObj?.checkpoints?.some((cp) => cp.id === formCheckpointId)) {
                            setFormCheckpointId('');
                          }
                        }}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">
                          {availableMilestonesForAction.length === 0
                            ? '-- No Milestones for this Working Area --'
                            : '-- Select Milestone / KPI --'}
                        </option>
                        {availableMilestonesForAction.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Checkpoint Selector */}
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Target Checkpoint
                      </label>
                      <select
                        value={formCheckpointId}
                        disabled={!formMilestoneId || availableCheckpointsForAction.length === 0}
                        onChange={(e) => {
                          const cpId = e.target.value;
                          setFormCheckpointId(cpId);
                          if (cpId && formContributionPercentage === '') {
                            const other = actions
                              .filter((a) => a.checkpointId === cpId && (!editingAction || a.id !== editingAction.id))
                              .reduce((sum, a) => sum + (Number(a.contributionPercentage) || 0), 0);
                            const rem = Math.max(0, 100 - other);
                            setFormContributionPercentage(rem > 0 ? (rem >= 25 ? 25 : rem) : 10);
                          }
                        }}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="">
                          {!formMilestoneId
                            ? '-- Select Milestone First --'
                            : availableCheckpointsForAction.length === 0
                            ? '-- No Checkpoints in this Milestone --'
                            : '-- Select Checkpoint --'}
                        </option>
                        {availableCheckpointsForAction.map((cp) => (
                          <option key={cp.id} value={cp.id}>
                            {cp.name} {cp.targetDate ? `(Due ${cp.targetDate})` : ''} {cp.isCompleted ? '✓ Done' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Contribution Percentage Input & Presets */}
                  {formCheckpointId && (
                    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-700/80 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <label className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                          Checkpoint Contribution Weight (%):
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={formContributionPercentage}
                            onChange={(e) => {
                              const val = e.target.value === '' ? '' : Math.min(100, Math.max(1, Number(e.target.value)));
                              setFormContributionPercentage(val);
                            }}
                            placeholder="e.g. 25"
                            className="w-20 text-xs px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white text-right font-bold focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">%</span>
                        </div>
                      </div>

                      {/* Quick Presets */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] text-zinc-400 mr-1">Presets:</span>
                        {[10, 25, 33, 50, 100].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setFormContributionPercentage(pct)}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                              formContributionPercentage === pct
                                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
                                : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                        {checkpointAllocationStats && checkpointAllocationStats.otherTotal < 100 && (
                          <button
                            type="button"
                            onClick={() => setFormContributionPercentage(100 - checkpointAllocationStats.otherTotal)}
                            className="px-2 py-0.5 rounded text-[10px] font-semibold border border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-750 transition-colors cursor-pointer"
                          >
                            Fill Remaining ({100 - checkpointAllocationStats.otherTotal}%)
                          </button>
                        )}
                      </div>

                      {/* Live Allocation Summary */}
                      {checkpointAllocationStats && (
                        <div className="pt-2 text-[11px] space-y-1">
                          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                            <span>
                              {checkpointAllocationStats.otherActionsCount > 0
                                ? `Already allocated by ${checkpointAllocationStats.otherActionsCount} action${checkpointAllocationStats.otherActionsCount > 1 ? 's' : ''}: ${checkpointAllocationStats.otherTotal}%`
                                : 'No other actions linked to this checkpoint yet.'}
                            </span>
                            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                              Total allocation: {checkpointAllocationStats.grandTotal}%
                            </span>
                          </div>

                          {/* Allocation Progress Bar */}
                          <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                checkpointAllocationStats.isExceeded
                                  ? 'bg-rose-500'
                                  : checkpointAllocationStats.grandTotal === 100
                                  ? 'bg-emerald-500'
                                  : 'bg-zinc-700 dark:bg-zinc-300'
                              }`}
                              style={{ width: `${Math.min(100, checkpointAllocationStats.grandTotal)}%` }}
                            />
                          </div>

                          {checkpointAllocationStats.isExceeded && (
                            <div className="flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400 pt-0.5">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>Total allocation exceeds 100% ({checkpointAllocationStats.grandTotal}%). Adjust weights if needed.</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : editingAction?.checkpointId ? (
                (() => {
                  const parentMs = milestones.find((m) =>
                    m.checkpoints?.some((cp) => cp.id === editingAction.checkpointId)
                  );
                  const cpObj = parentMs?.checkpoints?.find((cp) => cp.id === editingAction.checkpointId);
                  return (
                    <div className="p-3 bg-zinc-50 dark:bg-zinc-850/60 rounded-xl border border-zinc-200 dark:border-zinc-700/80 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-bold text-zinc-700 dark:text-zinc-300 text-[11px] uppercase tracking-wider">
                          Assigned Checkpoint
                        </div>
                        <span className="text-[10px] text-zinc-400">Admin Managed</span>
                      </div>
                      <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {cpObj?.name || 'Milestone Checkpoint'}
                      </div>
                      {parentMs && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                          Milestone: {parentMs.name}
                        </div>
                      )}
                      <div className="mt-1.5 text-[11px] text-zinc-600 dark:text-zinc-400 font-medium">
                        Contributes <span className="font-bold text-zinc-900 dark:text-zinc-100">{editingAction.contributionPercentage || 0}%</span> to this checkpoint.
                      </div>
                    </div>
                  );
                })()
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Context / Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Supporting notes, issue links, or obstacle details..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Completion Progress Note & Deliverable Output when status is completed */}
              {formStatus === 'completed' && (
                <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40 space-y-3">
                  <div className="text-xs font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider">
                    Completion Record Details
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Progress Note / Solution Summary (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={formCompletionComment}
                      onChange={(e) => setFormCompletionComment(e.target.value)}
                      placeholder="e.g. Completed benchmark testing and verified <18ms latency..."
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Deliverable / Output Link (Optional)
                    </label>
                    <input
                      type="text"
                      value={formCompletionOutput}
                      onChange={(e) => setFormCompletionOutput(e.target.value)}
                      placeholder="e.g. PR #48, Report PDF v1.2, or test suite log URL"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* Jira-Style Email Alert Option for Admin */}
              {isPIOrAdmin && formOwnerId !== currentUser?.id && (
                <div className="p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <span>Email alert</span>
                      </div>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                        Send an email changelog to assignee detailing what changed.
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={formEmailAlert}
                      onChange={(e) => setFormEmailAlert(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-zinc-300 peer-focus:outline-hidden rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-zinc-600 peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                {editingAction && (isPIOrAdmin || editingAction.ownerId === currentUser?.id) ? (
                  <button
                    type="button"
                    onClick={() => {
                      const act = editingAction;
                      setIsEditActionModalOpen(false);
                      setEditingAction(null);
                      setActionToDelete(act);
                    }}
                    className="px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Action</span>
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditActionModalOpen(false);
                      setEditingAction(null);
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm cursor-pointer transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete Action Modal */}
      {completingAction && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Complete Action
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Record optional progress notes and deliverables for quarterly project tracking.
                </p>
              </div>
            </div>

            <div className="mt-4 p-3 bg-zinc-50 dark:bg-zinc-850/50 rounded-xl border border-zinc-200/70 dark:border-zinc-800 text-xs mb-4">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">{completingAction.title}</span>
              <div className="text-zinc-500 dark:text-zinc-400 text-[11px] mt-0.5">
                Assigned to {users.find((u) => u.id === completingAction.ownerId)?.name || 'Member'}
              </div>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Progress Note / Accomplishment (Optional)
                </label>
                <textarea
                  rows={3}
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  placeholder="e.g. Completed benchmark testing and verified <18ms latency across test cases..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Output / Deliverable Link (Optional)
                </label>
                <input
                  type="text"
                  value={completionOutput}
                  onChange={(e) => setCompletionOutput(e.target.value)}
                  placeholder="e.g. PR #48, Report PDF v1.2, or test suite log URL"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setCompletingAction(null)}
                  className="w-full sm:w-auto px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleConfirmCompletion(false)}
                    className="w-full sm:w-auto px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg cursor-pointer"
                  >
                    Complete without Note
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmCompletion(true)}
                    className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm cursor-pointer"
                  >
                    Save & Complete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Action Confirmation Modal */}
      {actionToDelete && (
        <div
          className="fixed inset-0 z-70 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setActionToDelete(null)}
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
                  Delete Action?
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Are you sure you want to delete this action? This will permanently remove the action from the tracker.
                </p>

                {/* Action Details Card */}
                <div className="mt-3.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-white leading-snug break-words">
                    {actionToDelete.title}
                  </h4>
                  {actionToDelete.notes && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                      {actionToDelete.notes}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {(() => {
                      const owner = users.find((u) => u.id === actionToDelete.ownerId);
                      return owner ? (
                        <div className="flex items-center gap-1 text-zinc-600 dark:text-zinc-300 font-medium">
                          <UserIcon className="w-3 h-3 text-zinc-400 shrink-0" />
                          <span>{owner.name}</span>
                        </div>
                      ) : null;
                    })()}
                    {(() => {
                      const area = workingAreas.find((w) => w.id === actionToDelete.workingAreaId);
                      return area ? (
                        <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                          <Layers className="w-3 h-3 shrink-0" />
                          <span>{area.name}</span>
                        </div>
                      ) : null;
                    })()}
                    {actionToDelete.dueDate && (
                      <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                        <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
                        <span>Due: {actionToDelete.dueDate}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setActionToDelete(null)}
                className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteAction(actionToDelete.id);
                  if (selectedActionForDetail?.id === actionToDelete.id) {
                    setSelectedActionForDetail(null);
                  }
                  setActionToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Action</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
