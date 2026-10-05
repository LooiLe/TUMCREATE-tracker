'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import {
  ActionItem,
  ActionPriority,
  ActionStatus,
  ActionCategory,
  NonResearchSubCategory,
  NON_RESEARCH_SUBCATEGORY_CONFIG,
  PRIORITY_CONFIG,
  ACTION_STATUS_CONFIG,
  AVAILABILITY_LABELS,
  ROLE_LABELS,
  TimelineRecord,
  TimelineRecordType,
  TIMELINE_TYPE_CONFIG,
  User,
  CalendarEvent,
  isTumcInternalCategory,
} from '@/types';
import {
  CheckSquare,
  Plus,
  Filter,
  Search,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  User as UserIcon,
  Tag,
  Calendar,
  AlertOctagon,
  ArrowUp,
  Minus,
  ArrowDown,
  ArrowUpDown,
  SlidersHorizontal,
  Edit2,
  Trash2,
  Layers,
  Sparkles,
  HelpCircle,
  RotateCcw,
  FileText,
  Check,
  Eye,
  X,
  History,
  Target,
  CalendarDays,
  Table as TableIcon,
  LayoutGrid,
  FlaskConical,
  Briefcase,
} from 'lucide-react';
import Link from 'next/link';

export default function ActionsPage() {
  const {
    actions,
    workingAreas,
    milestones,
    users,
    currentUser,
    calendarCategories,
    createAction,
    updateAction,
    completeAction,
    reopenAction,
    toggleActionComplete,
    deleteAction,
    getTimelineRecords,
    getTimelineQuarters,
  } = useStore();

  // Filters & Views
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>('all');
  const [selectedWorkingAreaId, setSelectedWorkingAreaId] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [groupBy, setGroupBy] = useState<'person' | 'area' | 'none'>('none');
  const [sortBy, setSortBy] = useState<
    'priority_desc' | 'priority_asc' | 'dueDate_asc' | 'newest' | 'title_asc'
  >('priority_desc');
  const [isCompletedOpen, setIsCompletedOpen] = useState(true);

  // Tab Navigation: Active Actions vs History Archive
  const [activeTab, setActiveTab] = useState<'active' | 'archive'>('active');

  // Show/hide the advanced filter dropdowns
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Archive & Timeline State
  const archiveQuarters = useMemo(() => getTimelineQuarters(), [getTimelineQuarters]);
  const [selectedArchiveQuarter, setSelectedArchiveQuarter] = useState<string>(archiveQuarters[0] || '2026-Q3');
  const [selectedArchiveType, setSelectedArchiveType] = useState<string>('all');
  const [selectedArchiveAreaId, setSelectedArchiveAreaId] = useState<string>('all');
  const [selectedArchiveActorId, setSelectedArchiveActorId] = useState<string>('all');
  const [archiveSearchQuery, setArchiveSearchQuery] = useState('');
  const [archiveSortOrder, setArchiveSortOrder] = useState<'desc' | 'asc'>('desc');
  const [archiveViewMode, setArchiveViewMode] = useState<'table' | 'timeline'>('table');
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<TimelineRecord | null>(null);

  // Fetch all records for the selected archive quarter (excluding events with subcategory "TUMC - Internal")
  const rawArchiveRecords = useMemo(() => {
    return getTimelineRecords(selectedArchiveQuarter).filter((record) => {
      if (record.type === 'event') {
        const cat = calendarCategories?.find(
          (c) => c.id === (record.rawRecord as CalendarEvent)?.categoryId
        );
        const rawRec = record.rawRecord as any;
        if (
          isTumcInternalCategory(cat?.name) ||
          isTumcInternalCategory(rawRec?.categoryId) ||
          isTumcInternalCategory(rawRec?.subCategory) ||
          isTumcInternalCategory(rawRec?.category) ||
          isTumcInternalCategory(rawRec?.categoryName) ||
          isTumcInternalCategory(record.subCategory)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [getTimelineRecords, selectedArchiveQuarter, calendarCategories]);

  // Archive metric counts
  const archiveStats = useMemo(() => {
    const total = rawArchiveRecords.length;
    const actionsCount = rawArchiveRecords.filter((r) => r.type === 'action').length;
    const milestonesCount = rawArchiveRecords.filter((r) => r.type === 'milestone').length;
    const questionsCount = rawArchiveRecords.filter((r) => r.type === 'question').length;
    const eventsCount = rawArchiveRecords.filter((r) => r.type === 'event').length;
    return { total, actionsCount, milestonesCount, questionsCount, eventsCount };
  }, [rawArchiveRecords]);

  // Filtered Archive Records
  const filteredArchiveRecords = useMemo(() => {
    return rawArchiveRecords.filter((record) => {
      if (selectedArchiveType !== 'all' && record.type !== selectedArchiveType) return false;
      if (selectedArchiveAreaId !== 'all' && record.workingAreaId !== selectedArchiveAreaId) return false;
      if (selectedArchiveActorId !== 'all') {
        if (record.type === 'event') {
          const pIds = record.participantIds || (record.rawRecord as CalendarEvent)?.participantIds || [];
          if (!pIds.includes(selectedArchiveActorId)) return false;
        } else if (record.actorId !== selectedArchiveActorId) {
          return false;
        }
      }
      if (archiveSearchQuery.trim()) {
        const query = archiveSearchQuery.toLowerCase();
        const titleMatch = record.title.toLowerCase().includes(query);
        const detailsMatch = record.details?.toLowerCase().includes(query) || false;
        const commentMatch = record.comment?.toLowerCase().includes(query) || false;
        const outputMatch = record.output?.toLowerCase().includes(query) || false;
        let participantMatch = false;
        if (record.type === 'event') {
          const pIds = record.participantIds || (record.rawRecord as CalendarEvent)?.participantIds || [];
          participantMatch = pIds.some((pId) => {
            const u = users.find((user) => user.id === pId);
            return u?.name.toLowerCase().includes(query);
          });
        }
        if (!titleMatch && !detailsMatch && !commentMatch && !outputMatch && !participantMatch) return false;
      }
      return true;
    });
  }, [rawArchiveRecords, selectedArchiveType, selectedArchiveAreaId, selectedArchiveActorId, archiveSearchQuery, users]);

  // Sorted Archive Records
  const sortedArchiveRecords = useMemo(() => {
    return [...filteredArchiveRecords].sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      return archiveSortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });
  }, [filteredArchiveRecords, archiveSortOrder]);

  const formatQuarterLabel = (qStr: string) => {
    if (qStr === 'all') return 'All Quarters';
    const [year, q] = qStr.split('-');
    const isCurrent = archiveQuarters[0] === qStr;
    return `${year} ${q}${isCurrent ? ' (Current)' : ''}`;
  };

  const getActorInfo = (actorId?: string) => {
    if (!actorId) return null;
    return users.find((u) => u.id === actorId);
  };

  const getAreaInfo = (areaId?: string) => {
    if (!areaId) return null;
    return workingAreas.find((w) => w.id === areaId);
  };

  // Completion Modal State
  const [completingAction, setCompletingAction] = useState<ActionItem | null>(null);
  const [completionNote, setCompletionNote] = useState('');
  const [completionOutput, setCompletionOutput] = useState('');

  // Action Detail Modal State
  const [selectedActionForDetail, setSelectedActionForDetail] = useState<ActionItem | null>(null);

  // Auto-open action detail modal if ?actionId=... is in URL
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const actionId = params.get('actionId');
    if (actionId && actions.length > 0) {
      const target = actions.find((a) => a.id === actionId);
      if (target) {
        setSelectedActionForDetail(target);
      }
    }
  }, [actions]);

  // Action Deletion Confirmation Modal State
  const [actionToDelete, setActionToDelete] = useState<ActionItem | null>(null);

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingAction, setEditingAction] = useState<ActionItem | null>(null);

  // Completion Handlers
  const handleInitiateCompletion = (action: ActionItem) => {
    if (action.status === 'completed') {
      if (isPIOrAdmin || action.ownerId === currentUser.id) {
        reopenAction(action.id);
      } else {
        alert('Only the action owner, PI, or an administrator can reopen this action.');
      }
      return;
    }
    // Only the assigned user can mark an action as completed
    if (action.ownerId !== currentUser.id) {
      const ownerName = users.find((u) => u.id === action.ownerId)?.name || 'the assigned member';
      alert(`Only ${ownerName} (the assigned owner) can mark this action as completed.`);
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

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formOwnerId, setFormOwnerId] = useState(currentUser.id);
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

  const isPIOrAdmin = currentUser.role === 'pi' || currentUser.isAdministrator;

  // Open Create Modal (Supports specifying default category: 'research' or 'non_research')
  const handleOpenCreateModal = (defaultCategory: ActionCategory = 'research') => {
    setFormTitle('');
    setFormNotes('');
    setFormOwnerId(currentUser.id); // Defaults to current user
    setFormCategory(defaultCategory);
    setFormSubCategory('General');
    setFormWorkingAreaId(workingAreas[0]?.id || 'wa_1');
    setFormPriority('medium');
    setFormStatus('todo');
    setFormDueDate('');
    setFormCompletionComment('');
    setFormCompletionOutput('');
    setFormMilestoneId('');
    setFormCheckpointId('');
    setFormContributionPercentage('');
    setEditingAction(null);
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal (Supports active and completed actions)
  const handleOpenEditModal = (action: ActionItem) => {
    // Permission check: PI/Admin or Action Owner
    if (!isPIOrAdmin && action.ownerId !== currentUser.id) {
      alert('You can only edit actions assigned to you.');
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
    setIsCreateModalOpen(true);
  };

  // Checkpoint assignment helpers (Filtered strictly by selected Working Area)
  const availableMilestones = useMemo(() => {
    if (!formWorkingAreaId) return [];
    return milestones.filter(
      (m) => m.workingAreaId === formWorkingAreaId || m.kpiId === formWorkingAreaId
    );
  }, [milestones, formWorkingAreaId]);

  const selectedMilestoneObj = useMemo(() => {
    return availableMilestones.find((m) => m.id === formMilestoneId);
  }, [availableMilestones, formMilestoneId]);

  const availableCheckpoints = useMemo(() => {
    return selectedMilestoneObj?.checkpoints || [];
  }, [selectedMilestoneObj]);

  const checkpointAllocationStats = useMemo(() => {
    if (!formCheckpointId) return null;
    const otherActions = actions.filter(
      (a) => a.checkpointId === formCheckpointId && (!editingAction || a.id !== editingAction.id)
    );
    const otherTotal = otherActions.reduce(
      (sum, a) => sum + (Number(a.contributionPercentage) || 0),
      0
    );
    const thisVal = Number(formContributionPercentage) || 0;
    const grandTotal = otherTotal + thisVal;
    return {
      otherActionsCount: otherActions.length,
      otherTotal,
      grandTotal,
      isExceeded: grandTotal > 100,
    };
  }, [actions, formCheckpointId, editingAction, formContributionPercentage]);

  // Handle Save
  const handleSaveAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const isNonResearch = formCategory === 'non_research';
    const parsedPercentage =
      formCheckpointId && formContributionPercentage !== ''
        ? Math.min(100, Math.max(1, Math.round(Number(formContributionPercentage))))
        : undefined;

    if (editingAction) {
      updateAction(editingAction.id, {
        title: formTitle.trim(),
        notes: formNotes.trim() || undefined,
        ownerId: formOwnerId,
        category: formCategory,
        subCategory: isNonResearch ? (formSubCategory || undefined) : undefined,
        workingAreaId: isNonResearch ? undefined : formWorkingAreaId,
        priority: formPriority,
        status: formStatus,
        dueDate: formDueDate.trim() || undefined,
        completionComment: formStatus === 'completed' ? (formCompletionComment.trim() || undefined) : undefined,
        completionOutput: formStatus === 'completed' ? (formCompletionOutput.trim() || undefined) : undefined,
        ...(isPIOrAdmin
          ? {
              milestoneId: formCheckpointId ? (formMilestoneId || undefined) : undefined,
              checkpointId: formCheckpointId || undefined,
              contributionPercentage: parsedPercentage,
            }
          : {}),
      });
    } else {
      createAction({
        title: formTitle.trim(),
        notes: formNotes.trim() || undefined,
        ownerId: formOwnerId,
        category: formCategory,
        subCategory: isNonResearch ? (formSubCategory || undefined) : undefined,
        workingAreaId: isNonResearch ? undefined : formWorkingAreaId,
        priority: formPriority,
        status: formStatus,
        dueDate: formDueDate.trim() || undefined,
        ...(isPIOrAdmin && formCheckpointId
          ? {
              milestoneId: formMilestoneId || undefined,
              checkpointId: formCheckpointId,
              contributionPercentage: parsedPercentage,
            }
          : {}),
      });
    }

    setIsCreateModalOpen(false);
    setEditingAction(null);
  };

  // Helpers
  const isOverdue = (dueDate?: string) => {
    if (!dueDate) return false;
    const today = new Date().toISOString().split('T')[0];
    return dueDate < today;
  };

  // Relative date formatter — shows "Due in 3 days", "Overdue by 2 weeks" etc.
  const formatRelativeDate = (dueDate: string, overdue: boolean) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const due = new Date(dueDate + 'T00:00:00');
    const diffMs = due.getTime() - now.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return overdue ? 'Overdue today' : 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    if (diffDays === -1) return 'Overdue by 1 day';
    if (diffDays > 1 && diffDays <= 14) return `Due in ${diffDays} days`;
    if (diffDays < -1 && diffDays >= -14) return `Overdue by ${Math.abs(diffDays)} days`;
    if (diffDays > 14 && diffDays <= 30) return `Due in ${Math.ceil(diffDays / 7)} weeks`;
    if (diffDays < -14 && diffDays >= -30) return `Overdue by ${Math.ceil(Math.abs(diffDays) / 7)} weeks`;
    // Fallback to date string for > 30 days
    return overdue ? `Overdue (${dueDate})` : `Due ${dueDate}`;
  };

  // Quick filter chip handlers — stat card clicks
  const handleStatCardClick = (type: 'active' | 'urgent' | 'blocked' | 'completed') => {
    // Reset all filters first
    setSelectedOwnerId('all');
    setSelectedWorkingAreaId('all');
    setSelectedPriority('all');
    setSelectedStatus('all');
    setSearchQuery('');

    switch (type) {
      case 'active':
        setActiveTab('active');
        break;
      case 'urgent':
        setActiveTab('active');
        setSelectedPriority('urgent');
        break;
      case 'blocked':
        setActiveTab('active');
        setSelectedStatus('blocked');
        break;
      case 'completed':
        setActiveTab('archive');
        break;
    }
  };

  // Check if any quick-filter chip is active
  const isMyActionsActive = selectedOwnerId === currentUser.id;
  const isOverdueFilterActive = selectedStatus === 'all' && selectedPriority === 'all' && searchQuery === '__overdue__';
  const hasActiveFilters = selectedOwnerId !== 'all' || selectedWorkingAreaId !== 'all' || selectedPriority !== 'all' || selectedStatus !== 'all' || searchQuery !== '';

  const clearAllFilters = () => {
    setSelectedOwnerId('all');
    setSelectedWorkingAreaId('all');
    setSelectedPriority('all');
    setSelectedStatus('all');
    setSearchQuery('');
  };

  // Sort Action Helper
  const sortActions = (items: ActionItem[]) => {
    return [...items].sort((a, b) => {
      if (sortBy === 'priority_desc') {
        return PRIORITY_CONFIG[a.priority].order - PRIORITY_CONFIG[b.priority].order;
      }
      if (sortBy === 'priority_asc') {
        return PRIORITY_CONFIG[b.priority].order - PRIORITY_CONFIG[a.priority].order;
      }
      if (sortBy === 'dueDate_asc') {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      if (sortBy === 'title_asc') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });
  };

  // Filtered Actions
  const filteredActions = useMemo(() => {
    return actions.filter((act) => {
      if (selectedOwnerId !== 'all' && act.ownerId !== selectedOwnerId) return false;
      if (selectedWorkingAreaId !== 'all' && act.workingAreaId !== selectedWorkingAreaId) return false;
      if (selectedPriority !== 'all' && act.priority !== selectedPriority) return false;
      if (selectedStatus !== 'all' && act.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = act.title.toLowerCase().includes(q);
        const notesMatch = act.notes?.toLowerCase().includes(q);
        const subCatMatch = act.subCategory?.toLowerCase().includes(q);
        const owner = users.find((u) => u.id === act.ownerId);
        const ownerMatch = owner?.name.toLowerCase().includes(q);
        if (!titleMatch && !notesMatch && !ownerMatch && !subCatMatch) return false;
      }
      return true;
    });
  }, [actions, selectedOwnerId, selectedWorkingAreaId, selectedPriority, selectedStatus, searchQuery, users]);

  // Split Active vs Completed
  const activeActions = useMemo(() => {
    return filteredActions.filter((a) => a.status !== 'completed');
  }, [filteredActions]);

  const activeResearchActions = useMemo(() => {
    return activeActions.filter((a) => a.category !== 'non_research');
  }, [activeActions]);

  const activeNonResearchActions = useMemo(() => {
    return activeActions.filter((a) => a.category === 'non_research');
  }, [activeActions]);

  const completedActions = useMemo(() => {
    return filteredActions.filter((a) => a.status === 'completed');
  }, [filteredActions]);

  const completedResearchActions = useMemo(() => {
    return completedActions.filter((a) => a.category !== 'non_research');
  }, [completedActions]);

  const completedNonResearchActions = useMemo(() => {
    return completedActions.filter((a) => a.category === 'non_research');
  }, [completedActions]);

  // Attention Needed (Urgent, Overdue, Blocked)
  const attentionActions = useMemo(() => {
    return activeActions.filter(
      (a) => a.status === 'blocked' || a.priority === 'urgent' || isOverdue(a.dueDate)
    );
  }, [activeActions]);

  // Groupings
  const groupedByPerson = useMemo(() => {
    const map = new Map<string, ActionItem[]>();
    users.forEach((u) => map.set(u.id, []));
    activeActions.forEach((act) => {
      const list = map.get(act.ownerId) || [];
      list.push(act);
      map.set(act.ownerId, list);
    });
    return Array.from(map.entries()).map(([userId, acts]) => ({
      user: users.find((u) => u.id === userId)!,
      actions: sortActions(acts),
    })).filter((g) => g.user);
  }, [activeActions, users, sortBy]);

  const groupedByArea = useMemo(() => {
    const map = new Map<string, ActionItem[]>();
    workingAreas.forEach((w) => map.set(w.id, []));
    activeActions.forEach((act) => {
      if (act.workingAreaId) {
        const list = map.get(act.workingAreaId) || [];
        list.push(act);
        map.set(act.workingAreaId, list);
      }
    });
    return Array.from(map.entries()).map(([areaId, acts]) => ({
      area: workingAreas.find((w) => w.id === areaId)!,
      actions: sortActions(acts),
    })).filter((g) => g.area);
  }, [activeActions, workingAreas, sortBy]);

  // Render Priority Pill
  const renderPriorityBadge = (priority: ActionPriority) => {
    const config = PRIORITY_CONFIG[priority];
    let Icon = Minus;
    if (priority === 'urgent') Icon = AlertTriangle;
    if (priority === 'high') Icon = ArrowUp;
    if (priority === 'low') Icon = ArrowDown;

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${config.badgeClass}`}>
        <Icon className="w-3 h-3 shrink-0" />
        <span>{config.label}</span>
      </span>
    );
  };

  // Render Status Pill
  const renderStatusBadge = (status: ActionStatus) => {
    const config = ACTION_STATUS_CONFIG[status];
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${config.badgeClass}`}>
        <span>{config.label}</span>
      </span>
    );
  };

  // Action Card Component
  const ActionCard = ({ action, isAttentionItem }: { action: ActionItem; isAttentionItem?: boolean }) => {
    const owner = users.find((u) => u.id === action.ownerId);
    const area = workingAreas.find((w) => w.id === action.workingAreaId);
    const overdue = isOverdue(action.dueDate) && action.status !== 'completed';
    const canEdit = isPIOrAdmin || action.ownerId === currentUser.id;

    return (
      <div
        className={`group bg-white dark:bg-zinc-900 border rounded-xl p-3.5 shadow-xs hover:shadow-md transition-all ${
          action.status === 'blocked'
            ? 'border-rose-300 dark:border-rose-800/80 bg-rose-50/20 dark:bg-rose-950/10'
            : action.priority === 'urgent'
            ? 'border-red-200 dark:border-red-800/60'
            : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
        }`}
      >
        <div className="flex items-start gap-3">
          {/* Completion Checkbox (Only assignee can mark completed) */}
          <button
            onClick={() => handleInitiateCompletion(action)}
            disabled={action.status !== 'completed' && action.ownerId !== currentUser.id}
            title={
              action.status === 'completed'
                ? 'Click to reopen action'
                : action.ownerId !== currentUser.id
                ? `Only assigned member (${owner?.name || 'Assignee'}) can mark this completed`
                : 'Click to complete action'
            }
            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
              action.status === 'completed'
                ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                : action.ownerId !== currentUser.id
                ? 'border-zinc-200 dark:border-zinc-700 bg-zinc-100/60 dark:bg-zinc-800/60 text-transparent cursor-not-allowed opacity-50'
                : 'border-zinc-300 dark:border-zinc-600 hover:border-emerald-500 dark:hover:border-emerald-400 text-transparent hover:text-emerald-500 cursor-pointer'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Body */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h4
                onClick={() => setSelectedActionForDetail(action)}
                className={`text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-snug break-words cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors ${
                  action.status === 'completed' ? 'line-through text-zinc-400 dark:text-zinc-500' : ''
                }`}
                title="Click to view full details"
              >
                {action.title}
              </h4>

              {/* Action Buttons: View button only */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedActionForDetail(action)}
                  title="View full action details"
                  className="p-1 text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 rounded transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Notes */}
            {action.notes && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed line-clamp-2">
                {action.notes}
              </p>
            )}

            {/* Completed Progress Note & Output Summary */}
            {action.status === 'completed' && (action.completionComment || action.completionOutput || action.completedAt) && (
              <div className="mt-2.5 pt-2 border-t border-emerald-100 dark:border-emerald-950/60 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-lg p-2.5 text-xs">
                <div className="flex items-center justify-between text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold mb-1">
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Completed {action.completedAt ? new Date(action.completedAt).toLocaleDateString() : ''}</span>
                    {action.completedBy && (
                      <span className="text-[10px] text-emerald-700/80 font-normal">
                        by {users.find((u) => u.id === action.completedBy)?.name || 'Member'}
                      </span>
                    )}
                  </div>
                </div>

                {action.completionComment && (
                  <p className="text-zinc-700 dark:text-zinc-300 mt-1 italic text-[11px] leading-relaxed">
                    &ldquo;{action.completionComment}&rdquo;
                  </p>
                )}

                {action.completionOutput && (
                  <div className="mt-1.5 text-[11px] text-zinc-600 dark:text-zinc-300 flex items-start gap-1 bg-white/70 dark:bg-zinc-900/60 rounded px-2 py-1 border border-emerald-200/50 dark:border-emerald-900/40">
                    <span className="font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">Output:</span>
                    <span className="break-all">{action.completionOutput}</span>
                  </div>
                )}
              </div>
            )}

            {/* Meta Tags */}
            <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
              {/* Priority */}
              {renderPriorityBadge(action.priority)}

              {/* Status */}
              {renderStatusBadge(action.status)}

              {/* Working Area or Non-Research Sub-Category */}
              {action.category === 'non_research' ? (
                action.subCategory ? (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                      NON_RESEARCH_SUBCATEGORY_CONFIG[action.subCategory]?.badgeClass ||
                      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>{action.subCategory}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300">
                    <span>General</span>
                  </span>
                )
              ) : (
                groupBy !== 'area' && area && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                    <Tag className="w-3 h-3 text-zinc-400" />
                    <span>{area.name}</span>
                  </span>
                )
              )}

              {/* Checkpoint & Contribution Badge */}
              {action.checkpointId && (() => {
                const cp = milestones.flatMap((m) => m.checkpoints || []).find((c) => c.id === action.checkpointId);
                return (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                    title={`Contributes ${action.contributionPercentage ?? 0}% to checkpoint: ${cp?.name || 'Checkpoint'}`}
                  >
                    <Target className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                    <span className="truncate max-w-[130px] sm:max-w-[180px]">{cp?.name || 'Checkpoint'}</span>
                    {action.contributionPercentage !== undefined && (
                      <span className="font-bold text-purple-800 dark:text-purple-200 bg-purple-200/60 dark:bg-purple-900/60 px-1 rounded text-[10px]">
                        {action.contributionPercentage}%
                      </span>
                    )}
                  </span>
                );
              })()}

              {/* Owner Avatar & Name */}
              {owner && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 ml-auto">
                  <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px] font-bold overflow-hidden">
                    {owner.avatarUrl ? (
                      <img src={owner.avatarUrl} alt={owner.name} className="w-full h-full object-cover" />
                    ) : (
                      owner.name.charAt(0)
                    )}
                  </div>
                  <span className="truncate max-w-[120px]">{owner.name}</span>
                </span>
              )}

              {/* Due Date — relative formatting */}
              {action.dueDate && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md ${
                    overdue
                      ? 'bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/50'
                  }`}
                  title={action.dueDate}
                >
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{formatRelativeDate(action.dueDate, overdue)}</span>
                </span>
              )}

              {/* Blocker Shortcut to Questions Hub */}
              {action.status === 'blocked' && (
                <Link
                  href={`/questions?actionId=${action.id}&areaId=${action.workingAreaId}`}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/80 px-2 py-0.5 rounded-md hover:bg-rose-200 dark:hover:bg-rose-900/60 transition-colors border border-rose-200 dark:border-rose-800"
                >
                  <HelpCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                  <span>Resolve in Questions</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Actions Table Component (Compact table view matching supervisor requirements)
  const ActionsTable = ({
    actions,
    showPeopleColumn = true,
    showAreaColumn = true,
    variant = 'research',
  }: {
    actions: ActionItem[];
    showPeopleColumn?: boolean;
    showAreaColumn?: boolean;
    variant?: 'research' | 'non_research';
  }) => {
    if (actions.length === 0) {
      return (
        <div className="p-8 text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {variant === 'non_research' ? 'No non-research actions to display.' : 'No actions to display.'}
          </p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-zinc-50/90 dark:bg-zinc-800/60 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-800">
              <th className="py-2.5 px-3.5 min-w-[260px]">
                <button
                  type="button"
                  onClick={() => setSortBy(sortBy === 'title_asc' ? 'newest' : 'title_asc')}
                  className="inline-flex items-center gap-1 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors uppercase cursor-pointer"
                  title="Sort by Title"
                >
                  <span>Action</span>
                  <ArrowUpDown className="w-3 h-3 text-zinc-400" />
                </button>
              </th>
              <th className="py-2.5 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setSortBy(sortBy === 'priority_desc' ? 'priority_asc' : 'priority_desc')}
                  className="inline-flex items-center gap-1 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors uppercase cursor-pointer"
                  title="Sort by Priority"
                >
                  <span>Priority</span>
                  <ArrowUpDown className="w-3 h-3 text-zinc-400" />
                </button>
              </th>
              <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
              <th className="py-2.5 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setSortBy(sortBy === 'dueDate_asc' ? 'newest' : 'dueDate_asc')}
                  className="inline-flex items-center gap-1 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors uppercase cursor-pointer"
                  title="Sort by Deadline"
                >
                  <span>Deadline</span>
                  <ArrowUpDown className="w-3 h-3 text-zinc-400" />
                </button>
              </th>
              {showPeopleColumn && (
                <th className="py-2.5 px-3 whitespace-nowrap">People</th>
              )}
              {showAreaColumn && (
                <th className="py-2.5 px-3 whitespace-nowrap">
                  {variant === 'non_research' ? 'Sub-Category' : 'Working Area'}
                </th>
              )}
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {actions.map((act) => {
              const owner = users.find((u) => u.id === act.ownerId);
              const area = workingAreas.find((w) => w.id === act.workingAreaId);
              const overdue = isOverdue(act.dueDate) && act.status !== 'completed';

              return (
                <tr
                  key={act.id}
                  className={`group transition-colors hover:bg-blue-50/25 dark:hover:bg-blue-950/20 ${
                    act.status === 'blocked'
                      ? 'bg-rose-50/20 dark:bg-rose-950/10'
                      : act.priority === 'urgent'
                      ? 'bg-amber-50/15 dark:bg-amber-950/5'
                      : ''
                  }`}
                >
                  {/* Action Title + Completion Checkbox */}
                  <td className="py-2.5 px-3.5">
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => handleInitiateCompletion(act)}
                        disabled={act.status !== 'completed' && act.ownerId !== currentUser.id}
                        title={
                          act.status === 'completed'
                            ? 'Click to reopen action'
                            : act.ownerId !== currentUser.id
                            ? `Only assigned member (${owner?.name || 'Assignee'}) can mark this completed`
                            : 'Click to complete action'
                        }
                        className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                          act.status === 'completed'
                            ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                            : act.ownerId !== currentUser.id
                            ? 'border-zinc-200 dark:border-zinc-700 bg-zinc-100/60 dark:bg-zinc-800/60 text-transparent cursor-not-allowed opacity-50'
                            : 'border-zinc-300 dark:border-zinc-600 hover:border-emerald-500 dark:hover:border-emerald-400 text-transparent hover:text-emerald-500 cursor-pointer'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3 fill-current" />
                      </button>

                      <div className="min-w-0">
                        <span
                          onClick={() => setSelectedActionForDetail(act)}
                          className={`font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors leading-tight truncate max-w-[280px] sm:max-w-[420px] block ${
                            act.status === 'completed' ? 'line-through text-zinc-400 dark:text-zinc-500' : ''
                          }`}
                          title={act.title}
                        >
                          {act.title}
                        </span>

                        {act.checkpointId && (() => {
                          const cp = milestones.flatMap((m) => m.checkpoints || []).find((c) => c.id === act.checkpointId);
                          return (
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span
                                title={`Contributes ${act.contributionPercentage ?? 0}% to checkpoint: ${cp?.name || 'Checkpoint'}`}
                                className="inline-flex items-center gap-1 text-[10px] font-medium text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 rounded px-1.5 py-0.2"
                              >
                                <Target className="w-2.5 h-2.5 text-purple-500 shrink-0" />
                                <span className="truncate max-w-[180px] sm:max-w-[260px]">{cp?.name || 'Checkpoint'}</span>
                                {act.contributionPercentage !== undefined && (
                                  <span className="font-bold text-purple-800 dark:text-purple-200">({act.contributionPercentage}%)</span>
                                )}
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </td>

                  {/* Priority */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {renderPriorityBadge(act.priority)}
                  </td>

                  {/* Status */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      {renderStatusBadge(act.status)}
                      {act.status === 'blocked' && (
                        <Link
                          href={`/questions?actionId=${act.id}&areaId=${act.workingAreaId}`}
                          className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-400 hover:underline"
                          title="View or solve blocker in Questions Hub"
                        >
                          <HelpCircle className="w-2.5 h-2.5" />
                          <span>Blocker</span>
                        </Link>
                      )}
                    </div>
                  </td>

                  {/* Deadline */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {act.dueDate ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium text-[11px] ${
                          overdue
                            ? 'bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 font-semibold'
                            : 'text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/50'
                        }`}
                        title={act.dueDate}
                      >
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span>{formatRelativeDate(act.dueDate, overdue)}</span>
                      </span>
                    ) : (
                      <span className="text-zinc-400 text-[11px]">—</span>
                    )}
                  </td>

                  {/* People */}
                  {showPeopleColumn && (
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {owner ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px] font-bold overflow-hidden shrink-0">
                            {owner.avatarUrl ? (
                              <img src={owner.avatarUrl} alt={owner.name} className="w-full h-full object-cover" />
                            ) : (
                              owner.name.charAt(0)
                            )}
                          </div>
                          <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-[120px]" title={owner.name}>
                            {owner.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-400 text-[11px]">Unassigned</span>
                      )}
                    </td>
                  )}

                  {/* Working Area or Sub-Category */}
                  {showAreaColumn && (
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {variant === 'non_research' ? (
                        act.subCategory ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                              NON_RESEARCH_SUBCATEGORY_CONFIG[act.subCategory]?.badgeClass ||
                              'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <Layers className="w-2.5 h-2.5" />
                            <span>{act.subCategory}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300">
                            <span>General</span>
                          </span>
                        )
                      ) : area ? (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md max-w-[160px] truncate"
                          title={area.name}
                        >
                          <Tag className="w-2.5 h-2.5 text-zinc-400 shrink-0" />
                          <span className="truncate">{area.name}</span>
                        </span>
                      ) : (
                        <span className="text-zinc-400 text-[11px]">—</span>
                      )}
                    </td>
                  )}

                  {/* Details */}
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedActionForDetail(act)}
                      title="View full action details"
                      className="p-1 text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  // Archive Table Component (Compact table view matching supervisor requirements)
  const ArchiveTable = ({
    records,
    variant = 'research',
  }: {
    records: TimelineRecord[];
    variant?: 'research' | 'non_research';
  }) => {
    if (records.length === 0) {
      return (
        <div className="bg-zinc-50 dark:bg-zinc-850/40 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 text-center">
          <History className="w-7 h-7 text-zinc-400 mx-auto mb-1.5" />
          <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-0.5">
            {variant === 'non_research' ? 'No non-research archive items matching criteria' : 'No research activity recorded matching criteria'}
          </h3>
          <p className="text-[11px] text-zinc-500 max-w-sm mx-auto mb-2">
            No records match your filters for {formatQuarterLabel(selectedArchiveQuarter)}.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedArchiveType('all');
              setSelectedArchiveAreaId('all');
              setSelectedArchiveActorId('all');
              setArchiveSearchQuery('');
            }}
            className="px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-zinc-50/90 dark:bg-zinc-800/60 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider border-b border-zinc-200 dark:border-zinc-800">
              <th className="py-2.5 px-3.5 min-w-[260px]">Item Title</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Type</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
              <th className="py-2.5 px-3 whitespace-nowrap">People</th>
              <th className="py-2.5 px-3 whitespace-nowrap">
                {variant === 'non_research' ? 'Sub-Category' : 'Working Area'}
              </th>
              <th className="py-2.5 px-3 whitespace-nowrap">Deliverable / Output</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {records.map((record) => {
              const typeConfig = TIMELINE_TYPE_CONFIG[record.type];
              const actor = getActorInfo(record.actorId);
              const area = getAreaInfo(record.workingAreaId);
              const dateObj = new Date(record.date);
              const formattedDate = !isNaN(dateObj.getTime())
                ? dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                : record.date;

              return (
                <tr
                  key={record.id}
                  className="group transition-colors hover:bg-blue-50/25 dark:hover:bg-blue-950/20"
                >
                  {/* Title (Clickable to view details modal) */}
                  <td className="py-2.5 px-3.5">
                    <span
                      onClick={() => setSelectedRecordForDetail(record)}
                      className="font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors leading-tight truncate max-w-[280px] sm:max-w-[420px] block"
                      title={record.title}
                    >
                      {record.title}
                    </span>
                  </td>

                  {/* Type */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${typeConfig.badgeClass}`}>
                      {record.type === 'action' && <CheckSquare className="w-2.5 h-2.5" />}
                      {record.type === 'milestone' && <Target className="w-2.5 h-2.5" />}
                      {record.type === 'question' && <HelpCircle className="w-2.5 h-2.5" />}
                      {record.type === 'event' && <Calendar className="w-2.5 h-2.5" />}
                      <span>{typeConfig.label}</span>
                    </span>
                  </td>

                  {/* Date */}
                  <td className="py-2.5 px-3 whitespace-nowrap text-zinc-600 dark:text-zinc-400 text-[11px]">
                    {formattedDate}
                  </td>

                  {/* People */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {record.type === 'event' ? (
                      (() => {
                        const pIds = record.participantIds || (record.rawRecord as CalendarEvent)?.participantIds || [];
                        const participants = pIds.map((id) => users.find((u) => u.id === id)).filter((u): u is User => Boolean(u));
                        if (participants.length === 0) {
                          return <span className="text-zinc-400 text-[11px]">—</span>;
                        }
                        const participantNames = participants.map((p) => p.name).join(', ');
                        return (
                          <div
                            className="flex items-center gap-1.5"
                            title={`Participants: ${participantNames}`}
                          >
                            <div className="flex items-center -space-x-1.5 overflow-hidden shrink-0">
                              {participants.slice(0, 3).map((p) => (
                                <div
                                  key={p.id}
                                  title={`${p.name} (${ROLE_LABELS[p.role] || p.role})`}
                                  className="w-5 h-5 rounded-full bg-blue-600 text-white ring-1.5 ring-white dark:ring-zinc-900 flex items-center justify-center text-[9px] font-bold overflow-hidden shrink-0"
                                >
                                  {p.avatarUrl ? (
                                    <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                                  ) : (
                                    p.name.charAt(0)
                                  )}
                                </div>
                              ))}
                              {participants.length > 3 && (
                                <div className="w-5 h-5 rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 ring-1.5 ring-white dark:ring-zinc-900 flex items-center justify-center text-[8px] font-bold shrink-0">
                                  +{participants.length - 3}
                                </div>
                              )}
                            </div>
                            <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-[130px]" title={participantNames}>
                              {participants.length === 1
                                ? participants[0].name
                                : `${participants[0].name} +${participants.length - 1}`}
                            </span>
                          </div>
                        );
                      })()
                    ) : actor ? (
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px] font-bold overflow-hidden shrink-0">
                          {actor.avatarUrl ? (
                            <img src={actor.avatarUrl} alt={actor.name} className="w-full h-full object-cover" />
                          ) : (
                            actor.name.charAt(0)
                          )}
                        </div>
                        <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-[120px]" title={actor.name}>
                          {actor.name}
                        </span>
                      </div>
                    ) : (
                      <span className="text-zinc-400 text-[11px]">—</span>
                    )}
                  </td>

                  {/* Working Area / Sub-Category */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {variant === 'non_research' ? (
                      record.type === 'event' ? (
                        (() => {
                          const cat = calendarCategories?.find(
                            (c) => c.id === (record.rawRecord as CalendarEvent)?.categoryId
                          );
                          return (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                            >
                              <Calendar className="w-2.5 h-2.5" />
                              <span>{cat ? cat.name : 'Event'}</span>
                            </span>
                          );
                        })()
                      ) : record.subCategory ? (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                            NON_RESEARCH_SUBCATEGORY_CONFIG[record.subCategory]?.badgeClass ||
                            'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <Layers className="w-2.5 h-2.5" />
                          <span>{record.subCategory}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300">
                          <span>General</span>
                        </span>
                      )
                    ) : area ? (
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md max-w-[150px] truncate"
                        title={area.name}
                      >
                        <Tag className="w-2.5 h-2.5 text-zinc-400 shrink-0" />
                        <span className="truncate">{area.name}</span>
                      </span>
                    ) : (
                      <span className="text-zinc-400 text-[11px]">—</span>
                    )}
                  </td>

                  {/* Deliverable / Output */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {record.output ? (
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-900/60 max-w-[160px] truncate"
                        title={record.output}
                      >
                        <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">{record.output}</span>
                      </span>
                    ) : (
                      <span className="text-zinc-400 text-[11px]">—</span>
                    )}
                  </td>

                  {/* Details */}
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedRecordForDetail(record)}
                      title="View full details"
                      className="p-1 text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6">
      <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">
        
        {/* Top Header & Metrics Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Team Actions
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                {activeActions.length} Active
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Daily coordination hub — track active work, resolve blockers, and move toward project milestones.
            </p>
          </div>

          {/* Create Action Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleOpenCreateModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Action</span>
            </button>
          </div>
        </div>

        {/* 4 Clickable Summary Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <button
            type="button"
            onClick={() => handleStatCardClick('active')}
            className={`text-left bg-white dark:bg-zinc-900 border rounded-xl p-3.5 shadow-xs transition-all hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 cursor-pointer ${
              activeTab === 'active' && !hasActiveFilters
                ? 'border-blue-400 dark:border-blue-600 ring-2 ring-blue-100 dark:ring-blue-950'
                : 'border-zinc-200 dark:border-zinc-800'
            }`}
          >
            <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Active Actions
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">
              {activeActions.length}
            </div>
            <div className="text-[10px] text-zinc-400 mt-0.5">
              {activeResearchActions.length} Research · {activeNonResearchActions.length} Non-Research
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleStatCardClick('urgent')}
            className={`text-left border rounded-xl p-3.5 shadow-xs transition-all hover:shadow-md cursor-pointer ${
              selectedPriority === 'urgent'
                ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-400 dark:border-amber-600 ring-2 ring-amber-100 dark:ring-amber-950'
                : 'bg-white dark:bg-zinc-900 border-amber-200 dark:border-amber-900/40 bg-amber-50/20 dark:bg-amber-950/10 hover:border-amber-300 dark:hover:border-amber-700'
            }`}
          >
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Urgent / Overdue</span>
            </div>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
              {attentionActions.filter((a) => a.priority === 'urgent' || isOverdue(a.dueDate)).length}
            </div>
            <div className="text-[10px] text-amber-600/80 dark:text-amber-400/80 mt-0.5">Click to filter</div>
          </button>

          <button
            type="button"
            onClick={() => handleStatCardClick('blocked')}
            className={`text-left border rounded-xl p-3.5 shadow-xs transition-all hover:shadow-md cursor-pointer ${
              selectedStatus === 'blocked'
                ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-400 dark:border-rose-600 ring-2 ring-rose-100 dark:ring-rose-950'
                : 'bg-white dark:bg-zinc-900 border-rose-200 dark:border-rose-900/40 bg-rose-50/20 dark:bg-rose-950/10 hover:border-rose-300 dark:hover:border-rose-700'
            }`}
          >
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              <span>Blocked Items</span>
            </div>
            <div className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">
              {activeActions.filter((a) => a.status === 'blocked').length}
            </div>
            <div className="text-[10px] text-rose-600/80 dark:text-rose-400/80 mt-0.5">Click to filter</div>
          </button>

          <button
            type="button"
            onClick={() => handleStatCardClick('completed')}
            className={`text-left border rounded-xl p-3.5 shadow-xs transition-all hover:shadow-md cursor-pointer ${
              activeTab === 'archive'
                ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-400 dark:border-emerald-600 ring-2 ring-emerald-100 dark:ring-emerald-950'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-emerald-300 dark:hover:border-emerald-700'
            }`}
          >
            <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Completed</span>
            </div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {completedActions.length}
            </div>
            <div className="text-[10px] text-zinc-400 mt-0.5">Click to view archive</div>
          </button>
        </div>

        {/* Tab Navigation: Active Actions | History Archive */}
        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'active'
                ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-sm'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5" />
              Active Actions
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                activeTab === 'active'
                  ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'
                  : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400'
              }`}>
                {activeActions.length}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'archive'
                ? 'bg-white dark:bg-zinc-700 text-emerald-600 dark:text-emerald-300 shadow-sm'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              History Archive
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                activeTab === 'archive'
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400'
              }`}>
                {rawArchiveRecords.length}
              </span>
            </span>
          </button>
        </div>

        {/* ===== ACTIVE TAB CONTENT ===== */}
        {activeTab === 'active' && (
          <>
        {/* Consolidated Filter & View Controls Bar */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 mb-6 shadow-xs">
          {/* Row 1: Search + Quick Chips + Group Toggle */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search actions..."
                className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Quick Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              <button
                type="button"
                onClick={() => {
                  if (isMyActionsActive) {
                    setSelectedOwnerId('all');
                  } else {
                    setSelectedOwnerId(currentUser.id);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all border ${
                  isMyActionsActive
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-blue-300 dark:hover:border-blue-700'
                }`}
              >
                My Actions
              </button>
              <button
                type="button"
                onClick={() => {
                  if (selectedStatus === 'blocked') {
                    setSelectedStatus('all');
                  } else {
                    setSelectedStatus('blocked');
                    setSelectedPriority('all');
                  }
                }}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all border ${
                  selectedStatus === 'blocked'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-rose-300 dark:hover:border-rose-700'
                }`}
              >
                Blocked
              </button>
              <button
                type="button"
                onClick={() => {
                  if (selectedPriority === 'urgent') {
                    setSelectedPriority('all');
                  } else {
                    setSelectedPriority('urgent');
                    setSelectedStatus('all');
                  }
                }}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all border ${
                  selectedPriority === 'urgent'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-amber-300 dark:hover:border-amber-700'
                }`}
              >
                Urgent
              </button>

              {/* Advanced Filters Toggle */}
              <button
                type="button"
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition-all border flex items-center gap-1 ${
                  showAdvancedFilters || hasActiveFilters
                    ? 'bg-zinc-200 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-600'
                    : 'bg-white dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:text-zinc-700'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Filters</span>
                {hasActiveFilters && (
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                )}
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-2 py-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 font-medium transition-colors"
                >
                  Clear all
                </button>
              )}
            </div>

            {/* View Mode Toggle (Table / Cards) */}
            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg shrink-0 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1.5 ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
                title="Table View (Compact & scannable)"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1.5 ${
                  viewMode === 'cards'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
                title="Cards View (Detailed)"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
            </div>

            {/* Grouping Toggle */}
            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg shrink-0 text-xs">
              <button
                onClick={() => setGroupBy('none')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  groupBy === 'none'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
                title="Show all actions in one list"
              >
                All Actions
              </button>
              <button
                onClick={() => setGroupBy('person')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  groupBy === 'person'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
                title="Group actions by team member"
              >
                By Person
              </button>
              <button
                onClick={() => setGroupBy('area')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  groupBy === 'area'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
                title="Group actions by working area"
              >
                By Area
              </button>
            </div>
          </div>

          {/* Advanced Filters Panel (Collapsible) */}
          {showAdvancedFilters && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-3 mt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs">
              {/* Owner Filter */}
              <select
                value={selectedOwnerId}
                onChange={(e) => setSelectedOwnerId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
              >
                <option value="all">All Members</option>
                <optgroup label="Active Team">
                  {users.filter((u) => !u.isResigned).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </optgroup>
                {users.some((u) => u.isResigned) && (
                  <optgroup label="Alumni / Past Contributors">
                    {users.filter((u) => u.isResigned).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} (Alumni)
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {/* Working Area Filter */}
              <select
                value={selectedWorkingAreaId}
                onChange={(e) => setSelectedWorkingAreaId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
              >
                <option value="all">All Working Areas</option>
                {workingAreas.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              {/* Priority Filter */}
              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
              >
                <option value="all">All Statuses</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="blocked">Blocked</option>
                <option value="completed">Completed</option>
              </select>

              {/* Sort Order Selector */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200 font-medium focus:outline-hidden col-span-2 sm:col-span-1"
              >
                <option value="priority_desc">Sort: Priority (Urgent → Low)</option>
                <option value="priority_asc">Sort: Priority (Low → Urgent)</option>
                <option value="dueDate_asc">Sort: Due Date (Earliest)</option>
                <option value="newest">Sort: Recently Added</option>
                <option value="title_asc">Sort: Title (A → Z)</option>
              </select>
            </div>
          )}
        </div>

        {/* Active Actions List */}
        <div className="space-y-6">
          {activeActions.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-12 text-center shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-50 to-emerald-50 dark:from-blue-950/40 dark:to-emerald-950/40 flex items-center justify-center mx-auto mb-4 text-blue-500 dark:text-blue-400">
                <Sparkles className="w-7 h-7" />
              </div>
              {hasActiveFilters ? (
                <>
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200 mb-1">
                    No actions match your filters
                  </h3>
                  <p className="text-xs text-zinc-500 max-w-sm mx-auto mb-4">
                    Try adjusting your filter criteria to see more results.
                  </p>
                  <button
                    onClick={clearAllFilters}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear All Filters</span>
                  </button>
                </>
              ) : (
                <>
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200 mb-1">
                    All clear — no active actions! 🎉
                  </h3>
                  <p className="text-xs text-zinc-500 max-w-sm mx-auto mb-4">
                    The team is on top of things. Create a new action to keep the momentum going.
                  </p>
                  <button
                    onClick={() => handleOpenCreateModal()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create New Action</span>
                  </button>
                </>
              )}
            </div>
          ) : viewMode === 'table' ? (
            /* ===== TABLE VIEW (Compact & Scannable) ===== */
            groupBy === 'person' ? (
              groupedByPerson.map((grp) => {
                if (grp.actions.length === 0) return null;
                const avail = AVAILABILITY_LABELS[grp.user.availabilityStatus || 'active'];
                const personResearch = grp.actions.filter((a) => a.category !== 'non_research');
                const personNonResearch = grp.actions.filter((a) => a.category === 'non_research');

                return (
                  <div key={grp.user.id} className="space-y-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold overflow-hidden shadow-xs shrink-0">
                          {grp.user.avatarUrl ? (
                            <img src={grp.user.avatarUrl} alt={grp.user.name} className="w-full h-full object-cover" />
                          ) : (
                            grp.user.name.charAt(0)
                          )}
                        </div>
                        <span className="text-sm font-bold text-zinc-900 dark:text-white">{grp.user.name}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.2 rounded-md border ${avail.badgeClass}`}>
                          {avail.label}
                        </span>
                        <span className="text-xs text-zinc-400">
                          · {ROLE_LABELS[grp.user.role]} ({grp.actions.length} action{grp.actions.length !== 1 ? 's' : ''})
                        </span>
                      </div>
                    </div>

                    {/* Research Actions for this member */}
                    {personResearch.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                          <FlaskConical className="w-3.5 h-3.5 text-blue-600" />
                          <span>Research Actions</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                            {personResearch.length}
                          </span>
                        </div>
                        <ActionsTable actions={personResearch} showPeopleColumn={false} showAreaColumn={true} variant="research" />
                      </div>
                    )}

                    {/* Non-Research Actions for this member */}
                    {personNonResearch.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                          <Briefcase className="w-3.5 h-3.5 text-purple-600" />
                          <span>Non-Research Actions</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                            {personNonResearch.length}
                          </span>
                        </div>
                        <ActionsTable actions={personNonResearch} showPeopleColumn={false} showAreaColumn={true} variant="non_research" />
                      </div>
                    )}
                  </div>
                );
              })
            ) : groupBy === 'area' ? (
              <div className="space-y-6">
                {groupedByArea.map((grp) => {
                  if (grp.actions.length === 0) return null;

                  return (
                    <div key={grp.area.id} className="space-y-2">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2">
                          <Tag className="w-4 h-4 text-blue-600" />
                          <span className="text-sm font-bold text-zinc-900 dark:text-white">{grp.area.name}</span>
                          <span className="text-xs text-zinc-400">({grp.actions.length} actions)</span>
                        </div>
                      </div>
                      <ActionsTable actions={grp.actions} showPeopleColumn={true} showAreaColumn={false} variant="research" />
                    </div>
                  );
                })}

                {/* Non-Research Actions Section when grouped by area */}
                {activeNonResearchActions.length > 0 && (
                  <div className="space-y-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-purple-600" />
                        <span className="text-sm font-bold text-zinc-900 dark:text-white">Non-Research Actions</span>
                        <span className="text-xs text-zinc-400">({activeNonResearchActions.length} actions)</span>
                      </div>
                    </div>
                    <ActionsTable actions={sortActions(activeNonResearchActions)} showPeopleColumn={true} showAreaColumn={true} variant="non_research" />
                  </div>
                )}
              </div>
            ) : (
              /* Flat / All Actions: 2 Separate Tables for Research & Non-Research */
              <div className="space-y-8">
                {/* 1. Research Actions Table */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
                        <FlaskConical className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Research Actions</h3>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                            {activeResearchActions.length}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Active tasks aligned with project working areas
                        </p>
                      </div>
                    </div>

                  </div>
                  <ActionsTable
                    actions={sortActions(activeResearchActions)}
                    showPeopleColumn={true}
                    showAreaColumn={true}
                    variant="research"
                  />
                </div>

                {/* 2. Non-Research Actions Table */}
                <div className="space-y-3 pt-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-xs">
                        <Briefcase className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Non-Research Actions</h3>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                            {activeNonResearchActions.length}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          General operations, team activities, and collaborations
                        </p>
                      </div>
                    </div>
                  </div>
                  <ActionsTable
                    actions={sortActions(activeNonResearchActions)}
                    showPeopleColumn={true}
                    showAreaColumn={true}
                    variant="non_research"
                  />
                </div>
              </div>
            )
          ) : (
            /* ===== CARDS VIEW (Detailed Cards) ===== */
            groupBy === 'person' ? (
              /* Group By Person */
              groupedByPerson.map((grp) => {
                if (grp.actions.length === 0) return null;
                const avail = AVAILABILITY_LABELS[grp.user.availabilityStatus || 'active'];

                return (
                  <div key={grp.user.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-xs overflow-hidden">
                          {grp.user.avatarUrl ? (
                            <img src={grp.user.avatarUrl} alt={grp.user.name} className="w-full h-full object-cover" />
                          ) : (
                            grp.user.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-zinc-900 dark:text-white">{grp.user.name}</span>
                            <span className={`text-[10px] font-semibold px-2 py-0.2 rounded-md border ${avail.badgeClass}`}>
                              {avail.label}
                            </span>
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            {ROLE_LABELS[grp.user.role]} · {grp.actions.length} assigned action{grp.actions.length !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {grp.actions.map((act) => (
                        <ActionCard key={act.id} action={act} />
                      ))}
                    </div>
                  </div>
                );
              })
            ) : groupBy === 'area' ? (
              /* Group By Area */
              groupedByArea.map((grp) => {
                if (grp.actions.length === 0) return null;

                return (
                  <div key={grp.area.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-bold text-zinc-900 dark:text-white">{grp.area.name}</span>
                        <span className="text-xs text-zinc-400">({grp.actions.length} actions)</span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {grp.actions.map((act) => (
                        <ActionCard key={act.id} action={act} />
                      ))}
                    </div>
                  </div>
                );
              })
            ) : (
              /* Flat List Cards View Separated by Research & Non-Research */
              <div className="space-y-8">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 px-1">
                    <FlaskConical className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                      Research Actions ({activeResearchActions.length})
                    </h3>
                  </div>
                  <div className="space-y-2.5">
                    {sortActions(activeResearchActions).map((act) => (
                      <ActionCard key={act.id} action={act} />
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-2 px-1">
                    <Briefcase className="w-4 h-4 text-purple-600" />
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                      Non-Research Actions ({activeNonResearchActions.length})
                    </h3>
                  </div>
                  <div className="space-y-2.5">
                    {sortActions(activeNonResearchActions).map((act) => (
                      <ActionCard key={act.id} action={act} />
                    ))}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
          </>
        )}

        {/* ===== ARCHIVE TAB CONTENT ===== */}
        {activeTab === 'archive' && (
        <div id="archive">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
            {/* Header Accordion Bar */}
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white tracking-tight">
                      Completed Actions & History Archive
                    </h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                      {archiveStats.actionsCount} Actions · {rawArchiveRecords.length} Items
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Traceable quarterly archive of completed deliverables, reached milestones, resolved blockers, and past events.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCompletedOpen(!isCompletedOpen)}
                  className="p-2 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  title={isCompletedOpen ? 'Collapse archive' : 'Expand archive'}
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${isCompletedOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>

            {/* Archive Body */}
            {isCompletedOpen && (
              <div className="p-4 sm:p-6 space-y-6">
                {/* Full Quarterly Timeline Stream View */}
                <div className="space-y-6">
                    {/* Quarter Selector Tabs */}
                    <div className="bg-zinc-50 dark:bg-zinc-850/60 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 sm:p-3">
                      <div className="flex items-center justify-between gap-2 mb-2 px-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                          <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
                          <span>Reporting Quarter</span>
                        </div>
                        <span className="text-[11px] text-zinc-400">
                          Workspace timezone aligned
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        {archiveQuarters.map((q) => {
                          const isSelected = selectedArchiveQuarter === q;
                          return (
                            <button
                              key={q}
                              type="button"
                              onClick={() => setSelectedArchiveQuarter(q)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                isSelected
                                  ? 'bg-blue-600 text-white shadow-xs scale-100'
                                  : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200/80 dark:border-zinc-700'
                              }`}
                            >
                              {formatQuarterLabel(q)}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setSelectedArchiveQuarter('all')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            selectedArchiveQuarter === 'all'
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200/80 dark:border-zinc-700'
                          }`}
                        >
                          All Quarters
                        </button>
                      </div>
                    </div>

                    {/* 4 Metric Summary Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-emerald-50/30 dark:bg-emerald-950/10 border border-emerald-200 dark:border-emerald-950/60 rounded-xl p-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                            <CheckSquare className="w-3.5 h-3.5" />
                            <span>Actions Done</span>
                          </div>
                          <span className="text-[10px] text-emerald-600/80 font-medium">Logged</span>
                        </div>
                        <div className="text-2xl font-bold text-emerald-900 dark:text-emerald-200 mt-1">
                          {archiveStats.actionsCount}
                        </div>
                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">With notes & outputs</div>
                      </div>

                      <div className="bg-blue-50/30 dark:bg-blue-950/10 border border-blue-200 dark:border-blue-950/60 rounded-xl p-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] font-semibold text-blue-800 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1">
                            <Target className="w-3.5 h-3.5" />
                            <span>Milestones</span>
                          </div>
                          <span className="text-[10px] text-blue-600/80 font-medium">Reached</span>
                        </div>
                        <div className="text-2xl font-bold text-blue-900 dark:text-blue-200 mt-1">
                          {archiveStats.milestonesCount}
                        </div>
                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">KPI outcome checkpoints</div>
                      </div>

                      <div className="bg-purple-50/30 dark:bg-purple-950/10 border border-purple-200 dark:border-purple-950/60 rounded-xl p-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] font-semibold text-purple-800 dark:text-purple-400 uppercase tracking-wider flex items-center gap-1">
                            <HelpCircle className="w-3.5 h-3.5" />
                            <span>Blockers Solved</span>
                          </div>
                          <span className="text-[10px] text-purple-600/80 font-medium">Resolved</span>
                        </div>
                        <div className="text-2xl font-bold text-purple-900 dark:text-purple-200 mt-1">
                          {archiveStats.questionsCount}
                        </div>
                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">Team technical solutions</div>
                      </div>

                      <div className="bg-amber-50/30 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-950/60 rounded-xl p-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Past Events</span>
                          </div>
                          <span className="text-[10px] text-amber-600/80 font-medium">Conducted</span>
                        </div>
                        <div className="text-2xl font-bold text-amber-900 dark:text-amber-200 mt-1">
                          {archiveStats.eventsCount}
                        </div>
                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">Reviews, trials, demos</div>
                      </div>
                    </div>

                    {/* Filter & Search Toolbar */}
                    <div className="bg-zinc-50 dark:bg-zinc-850/60 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div className="relative lg:col-span-2">
                          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                          <input
                            type="text"
                            value={archiveSearchQuery}
                            onChange={(e) => setArchiveSearchQuery(e.target.value)}
                            placeholder="Search archive titles, notes, outputs..."
                            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <select
                            value={selectedArchiveType}
                            onChange={(e) => setSelectedArchiveType(e.target.value)}
                            className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="all">All Types ({archiveStats.total})</option>
                            <option value="action">Actions Completed ({archiveStats.actionsCount})</option>
                            <option value="milestone">Milestones Reached ({archiveStats.milestonesCount})</option>
                            <option value="question">Blockers Resolved ({archiveStats.questionsCount})</option>
                            <option value="event">Past Events ({archiveStats.eventsCount})</option>
                          </select>
                        </div>

                        <div>
                          <select
                            value={selectedArchiveAreaId}
                            onChange={(e) => setSelectedArchiveAreaId(e.target.value)}
                            className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="all">All Working Areas</option>
                            {workingAreas.map((area) => (
                              <option key={area.id} value={area.id}>
                                {area.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <select
                            value={selectedArchiveActorId}
                            onChange={(e) => setSelectedArchiveActorId(e.target.value)}
                            className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="all">All Team Members</option>
                            {users.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Sub-bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-500">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                            Quarter: {formatQuarterLabel(selectedArchiveQuarter)}
                          </span>
                          <span>·</span>
                          <span>Showing {sortedArchiveRecords.length} records</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* View Mode Toggle (Table / Timeline) */}
                          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg text-xs">
                            <button
                              type="button"
                              onClick={() => setArchiveViewMode('table')}
                              className={`px-2 py-1 rounded-md font-medium transition-all flex items-center gap-1 ${
                                archiveViewMode === 'table'
                                  ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-semibold'
                                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                              }`}
                              title="Table View (Compact & scannable)"
                            >
                              <TableIcon className="w-3 h-3" />
                              <span>Table</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setArchiveViewMode('timeline')}
                              className={`px-2 py-1 rounded-md font-medium transition-all flex items-center gap-1 ${
                                archiveViewMode === 'timeline'
                                  ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs font-semibold'
                                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                              }`}
                              title="Timeline Stream View"
                            >
                              <History className="w-3 h-3" />
                              <span>Timeline</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setArchiveSortOrder(archiveSortOrder === 'desc' ? 'asc' : 'desc')}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 font-medium text-zinc-700 dark:text-zinc-300 transition-colors"
                          >
                            <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{archiveSortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Archive Content: Table vs Timeline Stream */}
                    {archiveViewMode === 'table' ? (
                      <div className="space-y-8">
                        {/* 1. Research History Archive Table */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 px-1">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
                                <FlaskConical className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Research History Archive</h3>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                                    {sortedArchiveRecords.filter((r) => r.category !== 'non_research' && r.type !== 'event').length}
                                  </span>
                                </div>
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                  Completed research deliverables, milestone achievements, and blockers
                                </p>
                              </div>
                            </div>
                          </div>
                          <ArchiveTable
                            records={sortedArchiveRecords.filter((r) => r.category !== 'non_research' && r.type !== 'event')}
                            variant="research"
                          />
                        </div>

                        {/* 2. Non-Research History Archive Table */}
                        <div className="space-y-3 pt-2">
                          <div className="flex items-center justify-between gap-2 px-1">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-xs">
                                <Briefcase className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Non-Research History Archive</h3>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                                    {sortedArchiveRecords.filter((r) => r.category === 'non_research' || r.type === 'event').length}
                                  </span>
                                </div>
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                  Completed activities, external collaborations, general actions, and events
                                </p>
                              </div>
                            </div>
                          </div>
                          <ArchiveTable
                            records={sortedArchiveRecords.filter((r) => r.category === 'non_research' || r.type === 'event')}
                            variant="non_research"
                          />
                        </div>
                      </div>
                    ) : sortedArchiveRecords.length === 0 ? (
                      <div className="bg-zinc-50 dark:bg-zinc-850/40 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center">
                        <History className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
                        <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-1">
                          No activity recorded matching criteria
                        </h3>
                        <p className="text-[11px] text-zinc-500 max-w-sm mx-auto mb-3">
                          No records match your filters for {formatQuarterLabel(selectedArchiveQuarter)}.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedArchiveType('all');
                            setSelectedArchiveAreaId('all');
                            setSelectedArchiveActorId('all');
                            setArchiveSearchQuery('');
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                        >
                          Reset Filters
                        </button>
                      </div>
                    ) : (
                      <div className="relative pl-6 sm:pl-8 border-l-2 border-zinc-200 dark:border-zinc-800 space-y-4">
                        {sortedArchiveRecords.map((record) => {
                          const typeConfig = TIMELINE_TYPE_CONFIG[record.type];
                          const actor = getActorInfo(record.actorId);
                          const area = getAreaInfo(record.workingAreaId);
                          const dateObj = new Date(record.date);
                          const formattedDate = !isNaN(dateObj.getTime())
                            ? dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                            : record.date;

                          return (
                            <div key={record.id} className="relative group">
                              {/* Timeline Pin */}
                              <div
                                className="absolute -left-[31px] sm:-left-[39px] top-4 w-6 h-6 rounded-full border-2 border-white dark:border-zinc-900 flex items-center justify-center text-white shadow-xs"
                                style={{ backgroundColor: typeConfig.color }}
                              >
                                {record.type === 'action' && <CheckSquare className="w-3 h-3" />}
                                {record.type === 'milestone' && <Target className="w-3 h-3" />}
                                {record.type === 'question' && <HelpCircle className="w-3 h-3" />}
                                {record.type === 'event' && <Calendar className="w-3 h-3" />}
                              </div>

                              {/* Timeline Card */}
                              <div className="bg-white dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/70 hover:border-zinc-300 dark:hover:border-zinc-600 rounded-xl p-4 shadow-xs transition-all">
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                      <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${typeConfig.badgeClass}`}>
                                        {typeConfig.label}
                                      </span>

                                      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                                        {formattedDate}
                                      </span>

                                      {record.type === 'event' ? (
                                        (() => {
                                          const cat = calendarCategories?.find(
                                            (c) => c.id === (record.rawRecord as CalendarEvent)?.categoryId
                                          );
                                          return cat ? (
                                            <span
                                              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border"
                                              style={{
                                                backgroundColor: `${cat.colour}15`,
                                                borderColor: `${cat.colour}30`,
                                                color: cat.colour,
                                              }}
                                            >
                                              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: cat.colour }} />
                                              <span>{cat.name}</span>
                                            </span>
                                          ) : null;
                                        })()
                                      ) : area ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/60 px-2 py-0.5 rounded-md border border-zinc-200/60 dark:border-zinc-700/60">
                                          <Tag className="w-3 h-3 text-zinc-400" />
                                          <span>{area.name}</span>
                                        </span>
                                      ) : null}
                                    </div>

                                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                                      {record.title}
                                    </h3>

                                    {record.details && (
                                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                                        {record.details}
                                      </p>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecordForDetail(record)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 px-2.5 py-1.5 rounded-lg shrink-0 transition-colors cursor-pointer"
                                  >
                                    <span>View Details</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {(record.comment || record.output) && (
                                  <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-700/60 space-y-1.5">
                                    {record.comment && (
                                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border border-zinc-200/60 dark:border-zinc-800 text-xs">
                                        <span className="font-semibold text-zinc-800 dark:text-zinc-200 block mb-0.5">
                                          {record.type === 'question' ? 'Accepted Solution:' : 'Progress Summary:'}
                                        </span>
                                        <p className="text-zinc-600 dark:text-zinc-300 italic text-[11px] leading-relaxed">
                                          &ldquo;{record.comment}&rdquo;
                                        </p>
                                      </div>
                                    )}

                                    {record.output && (
                                      <div className="flex items-start gap-1.5 p-2 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40 text-xs">
                                        <span className="font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">Deliverable / Output:</span>
                                        <span className="text-zinc-700 dark:text-zinc-300 font-medium break-all">{record.output}</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {record.type === 'event' ? (
                                  (() => {
                                    const pIds = record.participantIds || (record.rawRecord as CalendarEvent)?.participantIds || [];
                                    const participants = pIds.map((id) => users.find((u) => u.id === id)).filter((u): u is User => Boolean(u));
                                    return (
                                      <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-700/60 flex items-center justify-between text-xs text-zinc-500">
                                        <div className="flex items-center gap-2 min-w-0">
                                          {participants.length > 0 ? (
                                            <>
                                              <div className="flex items-center -space-x-1.5 overflow-hidden shrink-0">
                                                {participants.slice(0, 4).map((p) => (
                                                  <div
                                                    key={p.id}
                                                    title={`${p.name} (${ROLE_LABELS[p.role] || p.role})`}
                                                    className="w-5 h-5 rounded-full bg-blue-600 text-white ring-1.5 ring-white dark:ring-zinc-900 flex items-center justify-center text-[9px] font-bold overflow-hidden shrink-0"
                                                  >
                                                    {p.avatarUrl ? (
                                                      <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                      p.name.charAt(0)
                                                    )}
                                                  </div>
                                                ))}
                                                {participants.length > 4 && (
                                                  <div className="w-5 h-5 rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 ring-1.5 ring-white dark:ring-zinc-900 flex items-center justify-center text-[8px] font-bold shrink-0">
                                                    +{participants.length - 4}
                                                  </div>
                                                )}
                                              </div>
                                              <span className="font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[280px]" title={participants.map((p) => p.name).join(', ')}>
                                                {participants.map((p) => p.name).join(', ')}
                                              </span>
                                            </>
                                          ) : (
                                            <span className="text-zinc-400 text-[11px]">No participants recorded</span>
                                          )}
                                        </div>
                                        <span className="text-[11px] text-zinc-400 shrink-0">{record.quarter}</span>
                                      </div>
                                    );
                                  })()
                                ) : actor && (
                                  <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-700/60 flex items-center justify-between text-xs text-zinc-500">
                                    <div className="flex items-center gap-2">
                                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold overflow-hidden">
                                        {actor.avatarUrl ? (
                                          <img src={actor.avatarUrl} alt={actor.name} className="w-full h-full object-cover" />
                                        ) : (
                                          actor.name.charAt(0)
                                        )}
                                      </div>
                                      <span className="font-medium text-zinc-700 dark:text-zinc-300">{actor.name}</span>
                                      <span className="text-[11px] text-zinc-400">({ROLE_LABELS[actor.role]})</span>
                                    </div>
                                    <span className="text-[11px] text-zinc-400">{record.quarter}</span>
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
            )}
          </div>
        </div>
        )}

      </div>

      {/* Action Completion Modal */}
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

            <div className="mt-4 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200/70 dark:border-zinc-800 text-xs mb-4">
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
                  className="w-full sm:w-auto px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleConfirmCompletion(false)}
                    className="w-full sm:w-auto px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg"
                  >
                    Complete without Note
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmCompletion(true)}
                    className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
                  >
                    Save & Complete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Action Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              {editingAction ? 'Edit Action' : 'Create New Action'}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              {editingAction
                ? 'Update details, priority, working area, or assignees.'
                : 'Define a concrete piece of work owned by a project member.'}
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
                        {users.filter((u) => !u.isResigned).map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({ROLE_LABELS[u.role]})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200 font-medium">
                        {currentUser.name} ({ROLE_LABELS[currentUser.role]})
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
                        {users.filter((u) => !u.isResigned).map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({ROLE_LABELS[u.role]})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200 font-medium">
                        {currentUser.name} ({ROLE_LABELS[currentUser.role]})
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
                          // Auto reset checkpoint if no longer valid
                          const msObj = milestones.find((m) => m.id === msId);
                          if (!msObj?.checkpoints?.some((cp) => cp.id === formCheckpointId)) {
                            setFormCheckpointId('');
                          }
                        }}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">
                          {availableMilestones.length === 0
                            ? '-- No Milestones for this Working Area --'
                            : '-- Select Milestone / KPI --'}
                        </option>
                        {availableMilestones.map((m) => (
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
                        disabled={!formMilestoneId || availableCheckpoints.length === 0}
                        onChange={(e) => {
                          const cpId = e.target.value;
                          setFormCheckpointId(cpId);
                          if (cpId && formContributionPercentage === '') {
                            // Default to remaining percentage up to 100% or 25%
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
                            : availableCheckpoints.length === 0
                            ? '-- No Checkpoints in this Milestone --'
                            : '-- Select Checkpoint --'}
                        </option>
                        {availableCheckpoints.map((cp) => (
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
                // Read-only view for regular members editing their own action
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

              <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                {editingAction && (isPIOrAdmin || editingAction.ownerId === currentUser.id) ? (
                  <button
                    type="button"
                    onClick={() => {
                      const act = editingAction;
                      setIsCreateModalOpen(false);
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
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm cursor-pointer transition-colors"
                  >
                    {editingAction ? 'Save Changes' : 'Create Action'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Action Detail Modal */}
      {selectedActionForDetail && (() => {
        const owner = users.find((u) => u.id === selectedActionForDetail.ownerId);
        const creator = users.find((u) => u.id === selectedActionForDetail.createdBy);
        const completedByUser = selectedActionForDetail.completedBy
          ? users.find((u) => u.id === selectedActionForDetail.completedBy)
          : null;
        const area = workingAreas.find((w) => w.id === selectedActionForDetail.workingAreaId);
        const canEdit = isPIOrAdmin || selectedActionForDetail.ownerId === currentUser.id;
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
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 rounded-lg"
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
                  {selectedActionForDetail.status === 'completed' && (isPIOrAdmin || selectedActionForDetail.ownerId === currentUser.id) && (
                    <button
                      type="button"
                      onClick={() => {
                        reopenAction(selectedActionForDetail.id);
                        setSelectedActionForDetail(null);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-xl flex items-center gap-1 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reopen Action</span>
                    </button>
                  )}

                  {selectedActionForDetail.status !== 'completed' && selectedActionForDetail.ownerId === currentUser.id && (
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

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        const act = selectedActionForDetail;
                        setSelectedActionForDetail(null);
                        handleOpenEditModal(act);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-xl flex items-center gap-1 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setActionToDelete(selectedActionForDetail)}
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
                  className="px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-xl ml-auto"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Timeline Record Detail Modal */}
      {selectedRecordForDetail && (() => {
        const typeCfg = TIMELINE_TYPE_CONFIG[selectedRecordForDetail.type];
        const actor = getActorInfo(selectedRecordForDetail.actorId);
        const area = getAreaInfo(selectedRecordForDetail.workingAreaId);
        const dateObj = new Date(selectedRecordForDetail.date);
        const formattedDate = !isNaN(dateObj.getTime())
          ? dateObj.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
          : selectedRecordForDetail.date;

        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-xl w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
              
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${typeCfg.badgeClass}`}>
                    {typeCfg.label}
                  </span>
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                    {selectedRecordForDetail.quarter}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedRecordForDetail(null)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Title & Date */}
              <div className="mt-4">
                <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white leading-snug">
                  {selectedRecordForDetail.title}
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{formattedDate}</span>
                </div>
              </div>

              {/* Metadata Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 p-3 bg-zinc-50 dark:bg-zinc-850/60 rounded-xl border border-zinc-100 dark:border-zinc-800 text-xs">
                <div>
                  <div className="text-[11px] text-zinc-400 font-semibold uppercase">
                    {selectedRecordForDetail.type === 'event' ? 'Participants' : 'Responsible Person'}
                  </div>
                  {selectedRecordForDetail.type === 'event' ? (
                    (() => {
                      const pIds = selectedRecordForDetail.participantIds || (selectedRecordForDetail.rawRecord as CalendarEvent)?.participantIds || [];
                      const participants = pIds
                        .map((id) => users.find((u) => u.id === id))
                        .filter((u): u is User => Boolean(u));
                      const creator = users.find((u) => u.id === (selectedRecordForDetail.rawRecord as CalendarEvent)?.createdBy);

                      return (
                        <div className="mt-1 space-y-1.5">
                          {participants.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {participants.map((p) => (
                                <span
                                  key={p.id}
                                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-medium text-[11px]"
                                >
                                  <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[8px] font-bold overflow-hidden shrink-0">
                                    {p.avatarUrl ? (
                                      <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                                    ) : (
                                      p.name.charAt(0)
                                    )}
                                  </div>
                                  <span>{p.name}</span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-zinc-500 mt-1 block">No participants</span>
                          )}
                          {creator && (
                            <div className="text-[10px] text-zinc-400">
                              Logged by: <span className="font-medium text-zinc-600 dark:text-zinc-300">{creator.name}</span>
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : actor ? (
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold overflow-hidden">
                        {actor.avatarUrl ? (
                          <img src={actor.avatarUrl} alt={actor.name} className="w-full h-full object-cover" />
                        ) : (
                          actor.name.charAt(0)
                        )}
                      </div>
                      <div>
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">{actor.name}</span>
                        <span className="text-[11px] text-zinc-400 ml-1">({ROLE_LABELS[actor.role]})</span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-zinc-500 mt-1 block">Project Team</span>
                  )}
                </div>

                <div>
                  <div className="text-[11px] text-zinc-400 font-semibold uppercase">
                    {selectedRecordForDetail.type === 'event' ? 'Category / Working Area' : 'Working Area'}
                  </div>
                  {selectedRecordForDetail.type === 'event' ? (
                    (() => {
                      const cat = calendarCategories?.find(
                        (c) => c.id === (selectedRecordForDetail.rawRecord as CalendarEvent)?.categoryId
                      );
                      const loc = (selectedRecordForDetail.rawRecord as CalendarEvent)?.location;
                      return (
                        <div className="mt-1 space-y-1">
                          <div className="flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200 font-semibold">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: cat?.colour || '#3B82F6' }}
                            />
                            <span>{cat?.name || 'Calendar Event'}</span>
                          </div>
                          {loc && (
                            <div className="text-[11px] text-zinc-500 truncate" title={loc}>
                              📍 {loc}
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : area ? (
                    <div className="flex items-center gap-1 mt-1 text-zinc-800 dark:text-zinc-200 font-semibold">
                      <Tag className="w-3.5 h-3.5 text-blue-600" />
                      <span>{area.name}</span>
                    </div>
                  ) : (
                    <span className="text-zinc-500 mt-1 block">General Project Scope</span>
                  )}
                </div>
              </div>

              {/* Description / Details */}
              {selectedRecordForDetail.details && (
                <div className="mt-4">
                  <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    Activity Context & Details
                  </div>
                  <div className="p-3 bg-white dark:bg-zinc-800/60 rounded-xl border border-zinc-200/70 dark:border-zinc-700/70 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {selectedRecordForDetail.details}
                  </div>
                </div>
              )}

              {/* Final Comment / Progress Summary */}
              {selectedRecordForDetail.comment && (
                <div className="mt-4">
                  <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    {selectedRecordForDetail.type === 'question' ? 'Accepted Solution' : 'Completion & Progress Note'}
                  </div>
                  <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40 text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed italic">
                    &ldquo;{selectedRecordForDetail.comment}&rdquo;
                  </div>
                </div>
              )}

              {/* Deliverable / Output Link */}
              {selectedRecordForDetail.output && (
                <div className="mt-4">
                  <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    Output & Artifact Summary
                  </div>
                  <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200/70 dark:border-zinc-700/70 text-xs flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200 break-all">{selectedRecordForDetail.output}</span>
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setSelectedRecordForDetail(null)}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer"
                >
                  Close
                </button>

                {selectedRecordForDetail.type === 'event' && (
                  <Link
                    href={selectedRecordForDetail.linkUrl}
                    onClick={() => setSelectedRecordForDetail(null)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-colors cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>View in Calendar</span>
                  </Link>
                )}

                {selectedRecordForDetail.type === 'action' && (isPIOrAdmin || selectedRecordForDetail.actorId === currentUser.id) && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const raw = selectedRecordForDetail.rawRecord as ActionItem;
                        const targetAction = actions.find((a) => a.id === raw.id) || raw;
                        setActionToDelete(targetAction);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 rounded-xl transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const raw = selectedRecordForDetail.rawRecord as ActionItem;
                        const targetAction = actions.find((a) => a.id === raw.id) || raw;
                        setSelectedRecordForDetail(null);
                        handleOpenEditModal(targetAction);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Action</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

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
                      const area = getAreaInfo(actionToDelete.workingAreaId);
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
                  if (selectedRecordForDetail?.rawRecord && (selectedRecordForDetail.rawRecord as ActionItem).id === actionToDelete.id) {
                    setSelectedRecordForDetail(null);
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
