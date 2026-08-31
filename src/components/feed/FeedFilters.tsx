'use client';

import React from 'react';
import { useStore } from '@/lib/store';
import { FilterState, UpdateType } from '@/types';
import { 
  Search, 
  Filter, 
  AlertOctagon, 
  X, 
  FileText, 
  CheckCircle2, 
  Lightbulb, 
  Flame, 
  HelpCircle 
} from 'lucide-react';

interface FeedFiltersProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onReset: () => void;
}

export function FeedFilters({ filters, onFilterChange, onReset }: FeedFiltersProps) {
  const { projects, users, currentUser } = useStore();

  const updateTypeOptions: { type: UpdateType; label: string; icon: any }[] = [
    { type: 'working_on', label: 'Working on', icon: FileText },
    { type: 'completed', label: 'Completed', icon: CheckCircle2 },
    { type: 'blocked', label: 'Blocked', icon: AlertOctagon },
    { type: 'decision', label: 'Decision', icon: Lightbulb },
    { type: 'opportunity', label: 'Opportunity', icon: Flame },
    { type: 'general', label: 'General', icon: HelpCircle },
  ];

  const hasActiveFilters = 
    filters.searchQuery.trim() !== '' ||
    filters.selectedProjectId !== 'all' ||
    filters.selectedAuthorId !== 'all' ||
    filters.selectedUpdateType !== 'all';

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-xs space-y-3.5">
      {/* Smart Filter Presets Bar (PRD Section 22) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <span className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider whitespace-nowrap mr-1">
          Quick Views:
        </span>

        <button
          type="button"
          onClick={() => onFilterChange({ ...filters, selectedUpdateType: 'blocked' })}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
            filters.selectedUpdateType === 'blocked'
              ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
              : 'bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 hover:bg-rose-100'
          }`}
        >
          <span>🚨 Active Blockers</span>
        </button>

        <button
          type="button"
          onClick={() => onFilterChange({ ...filters, selectedUpdateType: 'completed' })}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
            filters.selectedUpdateType === 'completed'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
              : 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100'
          }`}
        >
          <span>🏆 Completed Deliverables</span>
        </button>

        <button
          type="button"
          onClick={() => onFilterChange({ ...filters, selectedUpdateType: 'decision' })}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
            filters.selectedUpdateType === 'decision'
              ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
              : 'bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60 hover:bg-amber-100'
          }`}
        >
          <span>💡 Decisions & Architecture</span>
        </button>

        {projects.some(p => p.memberIds.includes(currentUser.id) || p.leadId === currentUser.id) && (
          <button
            type="button"
            onClick={() => {
              const myProj = projects.find(p => p.memberIds.includes(currentUser.id) || p.leadId === currentUser.id);
              if (myProj) onFilterChange({ ...filters, selectedProjectId: myProj.id });
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
              filters.selectedProjectId !== 'all' && projects.some(p => p.id === filters.selectedProjectId && (p.memberIds.includes(currentUser.id) || p.leadId === currentUser.id))
                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                : 'bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/60 hover:bg-blue-100'
            }`}
          >
            <span>🔬 My Projects</span>
          </button>
        )}
      </div>

      {/* Top row: Search input */}
      <div className="relative w-full">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={filters.searchQuery}
          onChange={(e) => onFilterChange({ ...filters, searchQuery: e.target.value })}
          placeholder="Search updates, keywords, #tags, findings..."
          className="w-full pl-9 pr-8 py-2 text-xs bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700/80 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
        />
        {filters.searchQuery && (
          <button
            onClick={() => onFilterChange({ ...filters, searchQuery: '' })}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Second row: Dropdown selectors for Project and Author */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        {/* Project Selector */}
        <div>
          <select
            value={filters.selectedProjectId}
            onChange={(e) => onFilterChange({ ...filters, selectedProjectId: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Research Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Author Selector */}
        <div>
          <select
            value={filters.selectedAuthorId}
            onChange={(e) => onFilterChange({ ...filters, selectedAuthorId: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Researchers</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Third row: Update Type chips + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-zinc-400 mr-1">Type:</span>
          <button
            type="button"
            onClick={() => onFilterChange({ ...filters, selectedUpdateType: 'all' })}
            className={`px-2.5 py-0.5 rounded-md text-xs font-medium border transition-colors ${
              filters.selectedUpdateType === 'all'
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 border-zinc-900 dark:border-white'
                : 'bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            All
          </button>
          {updateTypeOptions.map((opt) => {
            const isSelected = filters.selectedUpdateType === opt.type;
            const isBlocked = opt.type === 'blocked';
            const Icon = opt.icon;
            
            let buttonClasses = 'bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400';
            if (isSelected) {
              buttonClasses = isBlocked 
                ? 'bg-rose-600 text-white border-rose-600 font-semibold shadow-xs' 
                : 'bg-blue-600 text-white border-blue-600 font-semibold';
            } else if (isBlocked) {
              buttonClasses = 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-400 hover:border-rose-400';
            }

            return (
              <button
                type="button"
                key={opt.type}
                onClick={() => onFilterChange({ ...filters, selectedUpdateType: isSelected ? 'all' : opt.type })}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${buttonClasses}`}
              >
                <Icon className={`w-3 h-3 ${!isSelected && isBlocked ? 'text-rose-600 dark:text-rose-400' : ''}`} />
                {opt.label}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline font-medium ml-auto"
          >
            <X className="w-3.5 h-3.5" />
            Clear all filters
          </button>
        )}
      </div>
    </div>
  );
}
