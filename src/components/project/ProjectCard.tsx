'use client';

import React from 'react';
import Link from 'next/link';
import { Project } from '@/types';
import { useStore } from '@/lib/store';
import { ProjectStatusBadge } from './ProjectStatusBadge';
import { 
  FolderKanban, 
  Users, 
  Calendar, 
  Flag, 
  ArrowRight,
  Building2 
} from 'lucide-react';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const { usersMap, teamsMap, milestones } = useStore();

  const lead = usersMap.get(project.leadId);
  const team = project.teamId ? teamsMap.get(project.teamId) : null;
  
  const projectMilestones = milestones.filter(m => m.projectId === project.id);
  const nextMilestone = projectMilestones
    .filter(m => m.status !== 'completed')
    .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())[0];
  
  const completedMilestones = projectMilestones.filter(m => m.status === 'completed').length;

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
      <div>
        {/* Header with Team & Status */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <Building2 className="w-3.5 h-3.5 text-zinc-400" />
            <span className="truncate">{team?.name || 'Cross-Team Initiative'}</span>
          </div>
          <ProjectStatusBadge status={project.status} size="sm" />
        </div>

        {/* Project Title & Link */}
        <Link href={`/projects/${project.id}`} className="block group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 tracking-tight leading-snug">
            {project.name}
          </h3>
        </Link>

        {/* Description */}
        <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
          {project.description}
        </p>

        {/* Next Milestone Box */}
        {nextMilestone ? (
          <div className="mt-4 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800 text-xs">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              <Flag className="w-3 h-3 text-blue-500" />
              <span>Next Milestone:</span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                {nextMilestone.name}
              </span>
              <span className="text-[11px] font-mono text-zinc-400 flex-shrink-0">
                {nextMilestone.targetDate}
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-4 p-2.5 rounded-xl bg-zinc-50/50 dark:bg-zinc-800/30 text-[11px] text-zinc-400 italic">
            No upcoming milestones pending
          </div>
        )}
      </div>

      {/* Footer: Lead, Members count, Link */}
      <div className="mt-5 pt-3.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-700 dark:text-zinc-300">
            {lead?.name.charAt(0) || 'L'}
          </div>
          <span className="text-zinc-600 dark:text-zinc-400 truncate max-w-[120px]">
            Lead: {lead?.name || 'Unassigned'}
          </span>
        </div>

        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform"
        >
          <span>View Project</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
