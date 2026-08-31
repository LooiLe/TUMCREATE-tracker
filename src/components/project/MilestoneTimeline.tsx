'use client';

import React from 'react';
import { Milestone, MilestoneStatus } from '@/types';
import { useStore } from '@/lib/store';
import { isProjectLead } from '@/lib/permissions';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ArrowRight, 
  Calendar,
  Sparkles,
  ChevronRight,
  Milestone as MilestoneIcon,
  Flag
} from 'lucide-react';

interface MilestoneTimelineProps {
  projectId: string;
  milestones?: Milestone[];
  compact?: boolean;
}

export function MilestoneTimeline({ projectId, milestones: propMilestones, compact = false }: MilestoneTimelineProps) {
  const { milestones: allMilestones, projectsMap, currentUser, updateMilestoneStatus } = useStore();

  const project = projectsMap.get(projectId);
  const isLead = project ? isProjectLead(currentUser, project) : false;

  const milestones = (propMilestones || allMilestones.filter(m => m.projectId === projectId))
    .slice()
    .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime());

  if (milestones.length === 0) {
    return (
      <div className="p-8 text-center bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-700">
        <Flag className="w-8 h-8 text-zinc-400 mx-auto mb-2 opacity-60" />
        <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">No milestones scheduled</p>
        <p className="text-[11px] text-zinc-400 mt-0.5">Add milestones to visualize the project roadmap.</p>
      </div>
    );
  }

  const completedCount = milestones.filter(m => m.status === 'completed').length;
  const progressPercent = Math.round((completedCount / milestones.length) * 100);

  const getStatusBadge = (status: MilestoneStatus) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" />
            <span>Completed</span>
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 animate-pulse">
            <Clock className="w-3 h-3" />
            <span>In Progress</span>
          </span>
        );
      case 'delayed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
            <AlertTriangle className="w-3 h-3" />
            <span>Delayed</span>
          </span>
        );
      case 'upcoming':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            <Calendar className="w-3 h-3" />
            <span>Upcoming</span>
          </span>
        );
    }
  };

  const getNodeStyle = (status: MilestoneStatus) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-500 text-white ring-4 ring-emerald-100 dark:ring-emerald-950';
      case 'in_progress':
        return 'bg-blue-600 text-white ring-4 ring-blue-100 dark:ring-blue-950 animate-pulse';
      case 'delayed':
        return 'bg-amber-500 text-white ring-4 ring-amber-100 dark:ring-amber-950';
      case 'upcoming':
      default:
        return 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300';
    }
  };

  const today = new Date();

  return (
    <div className="space-y-6">
      {/* Milestone Progress Bar Header */}
      {!compact && (
        <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MilestoneIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                Roadmap Progress
              </h3>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {completedCount} of {milestones.length} milestones completed ({progressPercent}%)
            </p>
          </div>

          {/* Progress bar */}
          <div className="w-full sm:w-64 space-y-1.5">
            <div className="flex justify-between text-[10px] font-semibold text-zinc-500">
              <span>Execution Track</span>
              <span className="font-mono text-zinc-900 dark:text-zinc-200">{progressPercent}%</span>
            </div>
            <div className="w-full h-2.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Horizontal / Stepped Visual Timeline */}
      <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-zinc-200 dark:before:bg-zinc-800">
        {milestones.map((milestone, idx) => {
          const targetDate = new Date(milestone.targetDate);
          const isOverdue = targetDate < today && milestone.status !== 'completed';

          return (
            <div key={milestone.id} className="relative group">
              {/* Timeline Node Icon */}
              <div
                className={`absolute -left-6 sm:-left-8 top-1 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shadow-xs transition-transform group-hover:scale-110 ${getNodeStyle(
                  milestone.status
                )}`}
              >
                {milestone.status === 'completed' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>

              {/* Milestone Content Card */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-4 shadow-2xs hover:shadow-xs transition-all space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {milestone.name}
                    </h4>
                    {getStatusBadge(milestone.status)}
                    {isOverdue && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                        Overdue
                      </span>
                    )}
                  </div>

                  {/* Target Date & Lead Status Selector */}
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <div className="flex items-center gap-1 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1 rounded-lg border border-zinc-200/60 dark:border-zinc-700/60">
                      <Calendar className="w-3 h-3 text-zinc-400" />
                      <span>{milestone.targetDate}</span>
                    </div>

                    {isLead && (
                      <select
                        value={milestone.status}
                        onChange={(e) => updateMilestoneStatus(milestone.id, e.target.value as MilestoneStatus)}
                        className="px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="delayed">Delayed</option>
                      </select>
                    )}
                  </div>
                </div>

                {milestone.description && (
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed pt-1 border-t border-zinc-100 dark:border-zinc-800/60">
                    {milestone.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
