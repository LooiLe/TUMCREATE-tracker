'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { FilterState, Update } from '@/types';
import { UpdateCard } from './UpdateCard';
import { FeedFilters } from './FeedFilters';
import { Inbox, Sparkles, AlertOctagon } from 'lucide-react';

interface ActivityFeedProps {
  fixedProjectId?: string;
  showFilters?: boolean;
}

export function ActivityFeed({ fixedProjectId, showFilters = true }: ActivityFeedProps) {
  const { visibleUpdates, projectsMap } = useStore();

  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    selectedProjectId: fixedProjectId || 'all',
    selectedAuthorId: 'all',
    selectedUpdateType: 'all',
    visibilityFilter: 'all',
    selectedTeamId: 'all',
  });

  const handleResetFilters = () => {
    setFilters({
      searchQuery: '',
      selectedProjectId: fixedProjectId || 'all',
      selectedAuthorId: 'all',
      selectedUpdateType: 'all',
      visibilityFilter: 'all',
      selectedTeamId: 'all',
    });
  };

  // Apply filters to visible updates
  const filteredUpdates = useMemo(() => {
    return visibleUpdates.filter((upd) => {
      // Fixed project scope (e.g. on project detail page)
      if (fixedProjectId && upd.projectId !== fixedProjectId) {
        return false;
      }

      // Filter by Project
      if (filters.selectedProjectId !== 'all' && upd.projectId !== filters.selectedProjectId) {
        return false;
      }

      // Filter by Author
      if (filters.selectedAuthorId !== 'all' && upd.authorId !== filters.selectedAuthorId) {
        return false;
      }

      // Filter by Update Type
      if (filters.selectedUpdateType !== 'all' && upd.updateType !== filters.selectedUpdateType) {
        return false;
      }

      // Filter by Team
      if (filters.selectedTeamId !== 'all') {
        if (!upd.projectId) return false;
        const project = projectsMap.get(upd.projectId);
        if (project?.teamId !== filters.selectedTeamId) return false;
      }

      // Search Query (Text, Tags, Author name)
      if (filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        const matchesText = upd.text.toLowerCase().includes(query);
        const matchesTags = upd.tags.some((t) => t.toLowerCase().includes(query));
        const project = upd.projectId ? projectsMap.get(upd.projectId) : null;
        const matchesProject = project?.name.toLowerCase().includes(query);

        if (!matchesText && !matchesTags && !matchesProject) {
          return false;
        }
      }

      return true;
    });
  }, [visibleUpdates, fixedProjectId, filters, projectsMap]);

  const isBlockedFilterActive = filters.selectedUpdateType === 'blocked';

  return (
    <div className="space-y-4">
      {/* Filters (if enabled) */}
      {showFilters && (
        <FeedFilters
          filters={filters}
          onFilterChange={setFilters}
          onReset={handleResetFilters}
        />
      )}

      {/* Feed Status Summary */}
      <div className="flex items-center justify-between px-1 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
        <span>
          Showing <strong className="text-zinc-800 dark:text-zinc-200">{filteredUpdates.length}</strong> updates
          {isBlockedFilterActive && ' (Blocked Filter Active)'}
        </span>
      </div>

      {/* Feed List */}
      {filteredUpdates.length > 0 ? (
        <div className="space-y-3.5">
          {filteredUpdates.map((update) => (
            <UpdateCard key={update.id} update={update} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 sm:p-12 text-center bg-zinc-50/50 dark:bg-zinc-900/50">
          <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto mb-3">
            {isBlockedFilterActive ? (
              <AlertOctagon className="w-6 h-6 text-rose-500" />
            ) : (
              <Inbox className="w-6 h-6" />
            )}
          </div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
            {isBlockedFilterActive
              ? 'No active blockers found!'
              : 'No research updates match your filters'}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto mb-4">
            {isBlockedFilterActive
              ? 'All projects are currently moving forward smoothly without flagged blockers.'
              : 'Try clearing your filters or write a quick update above to share progress with your team.'}
          </p>
          {(filters.searchQuery || filters.selectedProjectId !== 'all' || filters.selectedAuthorId !== 'all' || filters.selectedUpdateType !== 'all') && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Reset all filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
