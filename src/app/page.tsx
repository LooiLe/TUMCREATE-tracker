'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import {
  ActionItem,
  ActionPriority,
  ActionStatus,
  PRIORITY_CONFIG,
  ACTION_STATUS_CONFIG,
  AVAILABILITY_LABELS,
  ROLE_LABELS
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
  SlidersHorizontal,
  Edit2,
  Trash2,
  Layers,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import Link from 'next/link';

export default function ActionsPage() {
  const {
    actions,
    workingAreas,
    users,
    currentUser,
    createAction,
    updateAction,
    toggleActionComplete,
    deleteAction,
  } = useStore();

  // Filters & Views
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>('all');
  const [selectedWorkingAreaId, setSelectedWorkingAreaId] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [groupBy, setGroupBy] = useState<'person' | 'area' | 'none'>('person');
  const [isCompletedOpen, setIsCompletedOpen] = useState(false);

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingAction, setEditingAction] = useState<ActionItem | null>(null);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formOwnerId, setFormOwnerId] = useState(currentUser.id);
  const [formWorkingAreaId, setFormWorkingAreaId] = useState(workingAreas[0]?.id || 'wa_1');
  const [formPriority, setFormPriority] = useState<ActionPriority>('medium');
  const [formStatus, setFormStatus] = useState<ActionStatus>('todo');
  const [formDueDate, setFormDueDate] = useState('');

  const isPIOrAdmin = currentUser.role === 'pi' || currentUser.isAdministrator;

  // Open Create Modal
  const handleOpenCreateModal = (prefillOwnerId?: string, prefillAreaId?: string) => {
    setFormTitle('');
    setFormNotes('');
    setFormOwnerId(prefillOwnerId || currentUser.id);
    setFormWorkingAreaId(prefillAreaId || workingAreas[0]?.id || 'wa_1');
    setFormPriority('medium');
    setFormStatus('todo');
    setFormDueDate('');
    setEditingAction(null);
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (action: ActionItem) => {
    // Permission check: PI/Admin or Action Owner
    if (!isPIOrAdmin && action.ownerId !== currentUser.id) {
      alert('You can only edit actions assigned to you.');
      return;
    }
    setFormTitle(action.title);
    setFormNotes(action.notes || '');
    setFormOwnerId(action.ownerId);
    setFormWorkingAreaId(action.workingAreaId);
    setFormPriority(action.priority);
    setFormStatus(action.status);
    setFormDueDate(action.dueDate || '');
    setEditingAction(action);
    setIsCreateModalOpen(true);
  };

  // Handle Save
  const handleSaveAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingAction) {
      updateAction(editingAction.id, {
        title: formTitle.trim(),
        notes: formNotes.trim() || undefined,
        ownerId: formOwnerId,
        workingAreaId: formWorkingAreaId,
        priority: formPriority,
        status: formStatus,
        dueDate: formDueDate || undefined,
      });
    } else {
      createAction({
        title: formTitle.trim(),
        notes: formNotes.trim() || undefined,
        ownerId: formOwnerId,
        workingAreaId: formWorkingAreaId,
        priority: formPriority,
        status: formStatus,
        dueDate: formDueDate || undefined,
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
        const owner = users.find((u) => u.id === act.ownerId);
        const ownerMatch = owner?.name.toLowerCase().includes(q);
        if (!titleMatch && !notesMatch && !ownerMatch) return false;
      }
      return true;
    });
  }, [actions, selectedOwnerId, selectedWorkingAreaId, selectedPriority, selectedStatus, searchQuery, users]);

  // Split Active vs Completed
  const activeActions = useMemo(() => {
    return filteredActions.filter((a) => a.status !== 'completed');
  }, [filteredActions]);

  const completedActions = useMemo(() => {
    return filteredActions.filter((a) => a.status === 'completed');
  }, [filteredActions]);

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
      actions: acts.sort((a, b) => PRIORITY_CONFIG[a.priority].order - PRIORITY_CONFIG[b.priority].order),
    })).filter((g) => g.user);
  }, [activeActions, users]);

  const groupedByArea = useMemo(() => {
    const map = new Map<string, ActionItem[]>();
    workingAreas.forEach((w) => map.set(w.id, []));
    activeActions.forEach((act) => {
      const list = map.get(act.workingAreaId) || [];
      list.push(act);
      map.set(act.workingAreaId, list);
    });
    return Array.from(map.entries()).map(([areaId, acts]) => ({
      area: workingAreas.find((w) => w.id === areaId)!,
      actions: acts.sort((a, b) => PRIORITY_CONFIG[a.priority].order - PRIORITY_CONFIG[b.priority].order),
    })).filter((g) => g.area);
  }, [activeActions, workingAreas]);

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
  const ActionCard = ({ action }: { action: ActionItem }) => {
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
          {/* Completion Checkbox */}
          <button
            onClick={() => toggleActionComplete(action.id)}
            title={action.status === 'completed' ? 'Mark as incomplete' : 'Mark as completed'}
            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
              action.status === 'completed'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-zinc-300 dark:border-zinc-600 hover:border-blue-500 dark:hover:border-blue-400 text-transparent hover:text-zinc-400'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Body */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h4
                className={`text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-snug break-words ${
                  action.status === 'completed' ? 'line-through text-zinc-400 dark:text-zinc-500' : ''
                }`}
              >
                {action.title}
              </h4>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                {canEdit && (
                  <button
                    onClick={() => handleOpenEditModal(action)}
                    title="Edit action"
                    className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {isPIOrAdmin && (
                  <button
                    onClick={() => {
                      if (confirm(`Delete action: "${action.title}"?`)) {
                        deleteAction(action.id);
                      }
                    }}
                    title="Delete action"
                    className="p-1 text-zinc-400 hover:text-rose-600 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Notes */}
            {action.notes && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed line-clamp-2">
                {action.notes}
              </p>
            )}

            {/* Meta Tags */}
            <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
              {/* Priority */}
              {renderPriorityBadge(action.priority)}

              {/* Status */}
              {renderStatusBadge(action.status)}

              {/* Working Area */}
              {area && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                  <Tag className="w-3 h-3 text-zinc-400" />
                  <span>{area.name}</span>
                </span>
              )}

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

              {/* Due Date */}
              {action.dueDate && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md ${
                    overdue
                      ? 'bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/50'
                  }`}
                >
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{overdue ? `Overdue (${action.dueDate})` : `Due ${action.dueDate}`}</span>
                </span>
              )}
            </div>
          </div>
        </div>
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

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs">
            <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Active Actions
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">
              {activeActions.length}
            </div>
            <div className="text-[10px] text-zinc-400 mt-0.5">Across 5 working areas</div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-900/40 rounded-xl p-3.5 shadow-xs bg-amber-50/20 dark:bg-amber-950/10">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Urgent / Overdue</span>
            </div>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
              {attentionActions.filter((a) => a.priority === 'urgent' || isOverdue(a.dueDate)).length}
            </div>
            <div className="text-[10px] text-amber-600/80 dark:text-amber-400/80 mt-0.5">Needs immediate focus</div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-900/40 rounded-xl p-3.5 shadow-xs bg-rose-50/20 dark:bg-rose-950/10">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              <span>Blocked Items</span>
            </div>
            <div className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">
              {activeActions.filter((a) => a.status === 'blocked').length}
            </div>
            <div className="text-[10px] text-rose-600/80 dark:text-rose-400/80 mt-0.5">
              <Link href="/questions" className="underline hover:text-rose-800">
                View help threads
              </Link>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs">
            <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Completed</span>
            </div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {completedActions.length}
            </div>
            <div className="text-[10px] text-zinc-400 mt-0.5">Archived history</div>
          </div>
        </div>

        {/* Filter & View Controls Bar */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 mb-6 shadow-xs space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search actions by title, notes, or owner..."
                className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Grouping Toggle */}
            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg shrink-0 text-xs">
              <span className="text-[10px] font-semibold text-zinc-400 px-2 uppercase">Group:</span>
              <button
                onClick={() => setGroupBy('person')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  groupBy === 'person'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                }`}
              >
                By Person
              </button>
              <button
                onClick={() => setGroupBy('area')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  groupBy === 'area'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                }`}
              >
                By Working Area
              </button>
              <button
                onClick={() => setGroupBy('none')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                  groupBy === 'none'
                    ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                }`}
              >
                Flat List
              </button>
            </div>
          </div>

          {/* Secondary Dropdown Filters */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
            {/* Owner Filter */}
            <select
              value={selectedOwnerId}
              onChange={(e) => setSelectedOwnerId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Members</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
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
          </div>
        </div>

        {/* Section 1: Attention Needed (Sticky Alert Banner if any) */}
        {attentionActions.length > 0 && selectedStatus === 'all' && (
          <div className="mb-6 bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <h2 className="text-xs sm:text-sm font-bold text-rose-950 dark:text-rose-200 uppercase tracking-wider">
                Attention Needed ({attentionActions.length} Actions)
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {attentionActions.map((act) => (
                <ActionCard key={`att_${act.id}`} action={act} />
              ))}
            </div>
          </div>
        )}

        {/* Section 2: Active Actions List */}
        <div className="space-y-6">
          {activeActions.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center">
              <CheckSquare className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">No active actions matching filters</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                All filtered actions are completed or no items match your search. Create a new action or reset filters.
              </p>
              <button
                onClick={() => handleOpenCreateModal()}
                className="mt-4 px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700"
              >
                Create Action
              </button>
            </div>
          ) : groupBy === 'person' ? (
            /* Group By Person */
            groupedByPerson.map((grp) => {
              if (grp.actions.length === 0) return null;
              const statusCfg = AVAILABILITY_LABELS[grp.user.availabilityStatus];

              return (
                <div key={grp.user.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs overflow-hidden">
                        {grp.user.avatarUrl ? (
                          <img src={grp.user.avatarUrl} alt={grp.user.name} className="w-full h-full object-cover" />
                        ) : (
                          grp.user.name.charAt(0)
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-zinc-900 dark:text-white">{grp.user.name}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusCfg.badgeClass}`}>
                            {statusCfg.label}
                          </span>
                        </div>
                        <div className="text-[10px] text-zinc-400">{ROLE_LABELS[grp.user.role]}</div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleOpenCreateModal(grp.user.id)}
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Action</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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

                    <button
                      onClick={() => handleOpenCreateModal(undefined, grp.area.id)}
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Action</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {grp.actions.map((act) => (
                      <ActionCard key={act.id} action={act} />
                    ))}
                  </div>
                </div>
              );
            })
          ) : (
            /* Flat List */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeActions.map((act) => (
                <ActionCard key={act.id} action={act} />
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Collapsible Completed Actions */}
        {completedActions.length > 0 && (
          <div className="mt-8 border-t border-zinc-200 dark:border-zinc-800 pt-6">
            <button
              onClick={() => setIsCompletedOpen(!isCompletedOpen)}
              className="flex items-center justify-between w-full p-3 bg-zinc-100 dark:bg-zinc-900/60 rounded-xl text-left hover:bg-zinc-200/70 dark:hover:bg-zinc-800/80 transition-colors"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                  Completed Actions Archive ({completedActions.length})
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-zinc-500 transition-transform ${isCompletedOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isCompletedOpen && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 animate-in fade-in">
                {completedActions.map((act) => (
                  <ActionCard key={act.id} action={act} />
                ))}
              </div>
            )}
          </div>
        )}

      </div>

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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Owner <span className="text-red-500">*</span>
                  </label>
                  <select
                    disabled={!isPIOrAdmin && editingAction?.ownerId !== currentUser.id}
                    value={formOwnerId}
                    onChange={(e) => setFormOwnerId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({ROLE_LABELS[u.role]})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Working Area <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formWorkingAreaId}
                    onChange={(e) => setFormWorkingAreaId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    {workingAreas.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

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
                    <option value="urgent">🔴 Urgent</option>
                    <option value="high">🟠 High</option>
                    <option value="medium">🔵 Medium</option>
                    <option value="low">⚪ Low</option>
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
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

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

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  {editingAction ? 'Save Changes' : 'Create Action'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
