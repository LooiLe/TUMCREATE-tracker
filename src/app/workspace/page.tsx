'use client';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { ProjectCard } from '@/components/project/ProjectCard';
import { UpdateCard } from '@/components/feed/UpdateCard';
import { QuickComposer } from '@/components/composer/QuickComposer';
import { 
  UserCheck, 
  FolderKanban, 
  History, 
  Flag, 
  Calendar,
  Lock,
  Sparkles,
  Info
} from 'lucide-react';

export default function WorkspacePage() {
  const { currentUser, projects, milestones, updates } = useStore();

  // Filter projects for current user
  const myProjects = projects.filter(
    p => p.memberIds.includes(currentUser.id) || p.leadId === currentUser.id
  );

  // Filter all updates created by current user (including drafts and restricted)
  const myUpdates = updates
    .filter(u => u.authorId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Upcoming milestones for my projects
  const myProjectIds = new Set(myProjects.map(p => p.id));
  const myMilestones = milestones
    .filter(m => myProjectIds.has(m.projectId))
    .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime());

  const upcomingMilestones = myMilestones.filter(m => m.status !== 'completed');

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-bold overflow-hidden shadow-sm flex-shrink-0">
            {currentUser.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
            ) : (
              currentUser.name.charAt(0)
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {currentUser.name}
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium capitalize">
                {currentUser.role.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {currentUser.title || 'Researcher'} &bull; {currentUser.institutionalId}
            </p>
          </div>
        </div>

        {/* Non-surveillance notice banner (PRD Section 7.2 & 9.4) */}
        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200/80 dark:border-zinc-700/80 text-[11px] text-zinc-500 dark:text-zinc-400 max-w-xs flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
          <span>
            Personal workspace for your coordination context. No productivity scoring or public rankings.
          </span>
        </div>
      </div>

      {/* Quick Composer for convenience */}
      <QuickComposer />

      {/* 3-Column Workspace Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: My Projects (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-blue-600" />
              My Projects ({myProjects.length})
            </h2>
            <Link href="/projects" className="text-xs font-semibold text-blue-600 hover:underline">
              Browse Directory
            </Link>
          </div>

          <div className="space-y-3.5">
            {myProjects.map(p => (
              <ProjectCard key={p.id} project={p} />
            ))}

            {myProjects.length === 0 && (
              <div className="p-8 text-center text-xs text-zinc-400 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-2xl">
                You are not currently assigned to any projects.
              </div>
            )}
          </div>
        </div>

        {/* Center / Right Column: My Recent Updates & Milestones (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Upcoming Milestones */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Flag className="w-4 h-4 text-emerald-600" />
              Upcoming Project Milestones ({upcomingMilestones.length})
            </h2>

            <div className="space-y-2.5">
              {upcomingMilestones.map(ms => {
                const proj = projects.find(p => p.id === ms.projectId);
                return (
                  <div
                    key={ms.id}
                    className="p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {ms.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                        {proj?.name}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-800 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 flex items-center gap-1 flex-shrink-0">
                      <Calendar className="w-3 h-3 text-zinc-400" />
                      {ms.targetDate}
                    </span>
                  </div>
                );
              })}

              {upcomingMilestones.length === 0 && (
                <p className="text-xs text-zinc-400 italic py-2">
                  No upcoming milestones pending for your projects.
                </p>
              )}
            </div>
          </div>

          {/* My Post History */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                My Activity History ({myUpdates.length})
              </h2>
            </div>

            <div className="space-y-3.5">
              {myUpdates.map(update => (
                <UpdateCard key={update.id} update={update} />
              ))}

              {myUpdates.length === 0 && (
                <div className="p-8 text-center text-xs text-zinc-400 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-2xl">
                  You haven't posted any updates yet. Use the composer above to share your first progress update.
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
