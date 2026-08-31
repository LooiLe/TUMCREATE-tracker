'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { isProjectLead } from '@/lib/permissions';
import { ProjectStatusBadge } from '@/components/project/ProjectStatusBadge';
import { MilestoneList } from '@/components/project/MilestoneList';
import { KPIList } from '@/components/project/KPIList';
import { DocumentExplorer } from '@/components/documents/DocumentExplorer';
import { QuickComposer } from '@/components/composer/QuickComposer';
import { ActivityFeed } from '@/components/feed/ActivityFeed';
import { ProjectSettingsModal } from '@/components/project/ProjectSettingsModal';
import { ProjectStatus } from '@/types';
import { 
  FolderKanban, 
  ArrowLeft, 
  Users, 
  Calendar, 
  Building2, 
  Flag, 
  Activity, 
  ShieldCheck,
  Clock,
  Gauge,
  Files,
  Sliders,
  UserPlus
} from 'lucide-react';

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params?.id as string;

  const { 
    projectsMap, 
    usersMap, 
    milestones, 
    kpis,
    documents,
    currentUser, 
    updateProjectStatus 
  } = useStore();

  const [activeTab, setActiveTab] = useState<'stream' | 'kpis' | 'documents' | 'team'>('stream');
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const project = projectsMap.get(projectId);

  if (!project) {
    return (
      <div className="p-12 text-center space-y-4">
        <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Project Not Found</h2>
        <p className="text-xs text-zinc-500">The requested research project does not exist or has been removed.</p>
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-xs text-blue-600 font-semibold hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Projects Directory</span>
        </Link>
      </div>
    );
  }

  const lead = usersMap.get(project.leadId);
  const projectMilestones = milestones.filter(m => m.projectId === project.id);
  const projectKpis = kpis.filter(k => k.projectId === project.id);
  const projectDocs = documents.filter(d => d.projectId === project.id);
  const isLead = isProjectLead(currentUser, project);

  const members = project.memberIds.map(id => usersMap.get(id)).filter(Boolean);

  const tabs = [
    { id: 'stream', label: 'Activity & Milestones', icon: Activity, count: null },
    { id: 'kpis', label: 'KPIs & Benchmarks', icon: Gauge, count: projectKpis.length },
    { id: 'documents', label: 'Documents & Files', icon: Files, count: projectDocs.length },
    { id: 'team', label: 'Team Members', icon: Users, count: members.length },
  ];

  return (
    <div className="space-y-6">
      {/* Back link */}
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Projects</span>
        </Link>
      </div>

      {/* Project Overview Header Card */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <FolderKanban className="w-3.5 h-3.5 text-blue-600" />
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">TUMCREATE Research Initiative</span>
              <span className="text-zinc-300 dark:text-zinc-700">&bull;</span>
              <span className="font-mono text-[11px]">
                {project.startDate} {project.targetEndDate ? `→ ${project.targetEndDate}` : ''}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
              {project.name}
            </h1>

            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {project.description}
            </p>
          </div>

          {/* Project Health Status & Lead Controls */}
          <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-2.5 flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400">Health:</span>
              <ProjectStatusBadge status={project.status} size="md" />
            </div>

            {(isLead || currentUser.role === 'admin') && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowSettingsModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer border border-zinc-200 dark:border-zinc-700"
                >
                  <Sliders className="w-3.5 h-3.5 text-blue-600" />
                  <span>Manage Project</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Project Meta Bar (Leads & Collaborators) */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span className="text-zinc-500">Lead:</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">{lead?.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-zinc-400">Members ({members.length}):</span>
            <div className="flex -space-x-1.5 overflow-hidden">
              {members.map((m) => (
                <div
                  key={m?.id}
                  title={`${m?.name} (${m?.title || m?.institutionalId})`}
                  className="inline-block h-6 w-6 rounded-full ring-2 ring-white dark:ring-zinc-900 bg-indigo-600 text-white text-[10px] font-bold text-center leading-6 overflow-hidden"
                >
                  {m?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.avatarUrl} alt={m.name} className="w-full h-full object-cover" />
                  ) : (
                    m?.name.charAt(0)
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex items-center gap-1 bg-white dark:bg-zinc-900 p-1.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs overflow-x-auto scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== null && tab.count > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  isActive 
                    ? 'bg-white/20 text-white' 
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Activity & Milestones */}
      {activeTab === 'stream' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in duration-150">
          {/* Left Column: Post Composer & Project Activity Stream */}
          <div className="lg:col-span-7 space-y-6">
            <QuickComposer defaultProjectId={project.id} />

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" />
                <span>Project Activity Stream</span>
              </h3>
              
              <ActivityFeed fixedProjectId={project.id} showFilters={true} />
            </div>
          </div>

          {/* Right Column: Milestones */}
          <div className="lg:col-span-5 space-y-6">
            <MilestoneList project={project} milestones={projectMilestones} />
          </div>
        </div>
      )}

      {/* Tab 2: KPIs & Benchmarks */}
      {activeTab === 'kpis' && (
        <div className="animate-in fade-in duration-150">
          <KPIList project={project} />
        </div>
      )}

      {/* Tab 3: Documents & Files */}
      {activeTab === 'documents' && (
        <div className="animate-in fade-in duration-150">
          <DocumentExplorer projectId={project.id} title={`${project.name} — Documents & Files`} />
        </div>
      )}

      {/* Tab 4: Team Members */}
      {activeTab === 'team' && (
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xs space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Project Team & Collaborators ({members.length})</span>
              </h3>
              <p className="text-xs text-zinc-500">
                Researchers and engineers collaborating on {project.name}.
              </p>
            </div>

            {(isLead || currentUser.role === 'admin') && (
              <button
                onClick={() => setShowSettingsModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-600 dark:text-blue-300 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Edit Team Roster</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
            {members.map((m) => (
              <div
                key={m?.id}
                className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs overflow-hidden flex-shrink-0">
                    {m?.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.avatarUrl} alt={m?.name} className="w-full h-full object-cover" />
                    ) : (
                      m?.name.charAt(0)
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-zinc-900 dark:text-zinc-100 truncate">{m?.name}</p>
                    <p className="text-[11px] text-zinc-500 truncate">{m?.title || m?.institutionalId}</p>
                    <p className="text-[10px] text-zinc-400 font-mono mt-0.5 truncate">{m?.email}</p>
                  </div>
                </div>

                {m?.id === project.leadId ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 flex-shrink-0">
                    Lead
                  </span>
                ) : (
                  <span className="text-[10px] text-zinc-400 flex-shrink-0 font-medium">
                    Researcher
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Project Settings & Governance Modal */}
      <ProjectSettingsModal
        project={project}
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
      />
    </div>
  );
}
