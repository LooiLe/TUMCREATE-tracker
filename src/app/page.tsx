'use client';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { QuickComposer } from '@/components/composer/QuickComposer';
import { ActivityFeed } from '@/components/feed/ActivityFeed';
import { ProjectStatusBadge } from '@/components/project/ProjectStatusBadge';
import { 
  FolderKanban, 
  Flag, 
  AlertOctagon, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2,
  Calendar,
  Building2
} from 'lucide-react';

export default function HomePage() {
  const { currentUser, projects, milestones, visibleUpdates } = useStore();

  // User's participating projects
  const myProjects = projects.filter(
    p => p.memberIds.includes(currentUser.id) || p.leadId === currentUser.id
  );

  // Active blockers visible to current user
  const activeBlockers = visibleUpdates.filter(u => u.updateType === 'blocked');

  // Upcoming milestones for my projects
  const myProjectIds = new Set(myProjects.map(p => p.id));
  const upcomingMilestones = milestones
    .filter(m => myProjectIds.has(m.projectId) && m.status !== 'completed')
    .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Pilot Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold backdrop-blur-xs mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-200" />
            <span>TUMCREATE Research Activity Stream</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Welcome back, {currentUser.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-blue-100/90 leading-relaxed">
            Share progress once, keep collaborators in sync, and stay on top of upcoming research milestones without reporting overhead.
          </p>
        </div>

        {/* Decorative background shape */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Main Grid: Feed on Left, Coordination Sidebar on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left / Main Stream (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Quick Composer */}
          <QuickComposer />

          {/* Activity Feed */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
                <span>Recent Research Activity</span>
              </h2>
            </div>
            <ActivityFeed />
          </div>
        </div>

        {/* Right Sidebar: Context & Coordination (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          
          {/* Active Blocker Alert Box (if any) */}
          {activeBlockers.length > 0 && (
            <div className="bg-rose-50 dark:bg-rose-950/40 rounded-2xl border border-rose-200 dark:border-rose-800/80 p-4 shadow-xs">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-bold text-xs">
                <AlertOctagon className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>Active Research Blockers ({activeBlockers.length})</span>
              </div>
              <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80 mt-1">
                Colleagues flagged blockers requiring technical input or coordination.
              </p>
              <div className="mt-3 space-y-2">
                {activeBlockers.slice(0, 2).map((blk) => (
                  <div key={blk.id} className="p-2 bg-white dark:bg-zinc-900 rounded-xl border border-rose-200/60 dark:border-rose-900 text-xs">
                    <p className="line-clamp-2 text-zinc-800 dark:text-zinc-200 font-medium">
                      {blk.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My Projects Card */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <FolderKanban className="w-4 h-4 text-blue-600" />
                My Active Projects
              </h3>
              <Link href="/projects" className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-2.5">
              {myProjects.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="block p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-blue-50/50 dark:hover:bg-zinc-800 transition-colors border border-zinc-100 dark:border-zinc-800 group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-1">
                      {p.name}
                    </span>
                    <ProjectStatusBadge status={p.status} size="sm" />
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1">
                    {p.description}
                  </p>
                </Link>
              ))}

              {myProjects.length === 0 && (
                <p className="text-xs text-zinc-400 italic py-2">
                  Not currently assigned to any projects.
                </p>
              )}
            </div>
          </div>

          {/* Upcoming Milestones Card */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-emerald-600" />
                Upcoming Milestones
              </h3>
            </div>

            <div className="space-y-2">
              {upcomingMilestones.map((ms) => {
                const proj = projects.find(p => p.id === ms.projectId);
                return (
                  <div
                    key={ms.id}
                    className="p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200 line-clamp-1">
                        {ms.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="truncate">{proj?.name || 'Project'}</span>
                      <span className="font-mono text-zinc-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {ms.targetDate}
                      </span>
                    </div>
                  </div>
                );
              })}

              {upcomingMilestones.length === 0 && (
                <p className="text-xs text-zinc-400 italic py-2">
                  No upcoming milestones scheduled.
                </p>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
