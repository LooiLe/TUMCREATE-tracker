'use client';

import React, { useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { ProjectStatusBadge } from '@/components/project/ProjectStatusBadge';
import { 
  Users, 
  ArrowLeft, 
  Mail, 
  MapPin, 
  Building2, 
  FolderKanban, 
  Activity, 
  Files, 
  Download, 
  Sparkles, 
  Calendar, 
  Tag, 
  ShieldCheck,
  AlertOctagon,
  CheckCircle2,
  FileText
} from 'lucide-react';

export default function ResearcherProfilePage() {
  const params = useParams();
  const router = useRouter();
  const userId = params?.id as string;

  const { users, projects, updates, documents, usersMap } = useStore();

  const [activeTab, setActiveTab] = useState<'projects' | 'activity' | 'documents'>('projects');
  const [activityTypeFilter, setActivityTypeFilter] = useState<string>('all');

  const user = usersMap.get(userId);

  // Projects led by user
  const ledProjects = useMemo(() => {
    return projects.filter(p => p.leadId === userId);
  }, [projects, userId]);

  // Projects where user is a member
  const memberProjects = useMemo(() => {
    return projects.filter(p => p.memberIds.includes(userId) && p.leadId !== userId);
  }, [projects, userId]);

  // Updates authored by user
  const userUpdates = useMemo(() => {
    return updates
      .filter(u => u.authorId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [updates, userId]);

  const filteredUpdates = useMemo(() => {
    if (activityTypeFilter === 'all') return userUpdates;
    return userUpdates.filter(u => u.updateType === activityTypeFilter);
  }, [userUpdates, activityTypeFilter]);

  // Uploaded Documents
  const userDocuments = useMemo(() => {
    return documents.filter(d => d.uploadedBy === userId);
  }, [documents, userId]);

  if (!user) {
    return (
      <div className="p-12 text-center space-y-4">
        <h2 className="text-xl font-bold text-zinc-800 dark:text-zinc-200">Researcher Profile Not Found</h2>
        <p className="text-sm text-zinc-500">The requested researcher profile does not exist or has been removed.</p>
        <Link
          href="/people"
          className="inline-flex items-center gap-2 text-sm text-blue-600 font-semibold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to People Directory</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      
      {/* Back Navigation */}
      <div>
        <Link
          href="/people"
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to People Directory</span>
        </Link>
      </div>

      {/* Researcher Profile Banner Card */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          
          {/* Avatar */}
          <div className="w-24 h-24 rounded-3xl bg-zinc-100 dark:bg-zinc-800 border-2 border-zinc-200 dark:border-zinc-700 overflow-hidden flex-shrink-0 shadow-md">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-bold text-3xl text-zinc-600 dark:text-zinc-300">
                {user.name.charAt(0)}
              </div>
            )}
          </div>

          {/* Core Info */}
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                {user.name}
              </h1>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300 capitalize">
                {user.role.replace('_', ' ')}
              </span>
              <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                {user.institutionalId}
              </span>
            </div>

            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {user.title || 'Researcher'}
            </p>

            {/* Department & Location */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400 pt-1">
              {user.department && (
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{user.department}</span>
                </div>
              )}
              {user.location && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{user.location}</span>
                </div>
              )}
              <a
                href={`mailto:${user.email}`}
                className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{user.email}</span>
              </a>
            </div>
          </div>

          {/* Quick Stat Counters */}
          <div className="flex items-center gap-4 sm:gap-6 bg-zinc-50 dark:bg-zinc-800/60 p-4 rounded-2xl border border-zinc-200/70 dark:border-zinc-700/60 self-stretch md:self-auto justify-around">
            <div className="text-center">
              <div className="text-xl font-bold text-zinc-900 dark:text-white">
                {ledProjects.length + memberProjects.length}
              </div>
              <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">
                Projects
              </div>
            </div>
            <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-700" />
            <div className="text-center">
              <div className="text-xl font-bold text-zinc-900 dark:text-white">
                {userUpdates.length}
              </div>
              <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">
                Updates
              </div>
            </div>
            <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-700" />
            <div className="text-center">
              <div className="text-xl font-bold text-zinc-900 dark:text-white">
                {userDocuments.length}
              </div>
              <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400">
                Files
              </div>
            </div>
          </div>

        </div>

        {/* Bio & Skills */}
        <div className="mt-6 pt-6 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
          {user.bio && (
            <div>
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">
                About & Research Focus
              </h3>
              <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {user.bio}
              </p>
            </div>
          )}

          {user.skills && user.skills.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                Technical Expertise & Specializations
              </h3>
              <div className="flex flex-wrap gap-2">
                {user.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="text-xs px-3 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium border border-zinc-200/50 dark:border-zinc-700/50"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800">
        <button
          onClick={() => setActiveTab('projects')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'projects'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          <span>Research Projects ({ledProjects.length + memberProjects.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('activity')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'activity'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Authored Updates ({userUpdates.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('documents')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'documents'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Files className="w-4 h-4" />
          <span>Uploaded Files ({userDocuments.length})</span>
        </button>
      </div>

      {/* Tab 1: Research Projects */}
      {activeTab === 'projects' && (
        <div className="space-y-6">
          
          {/* Projects Led */}
          {ledProjects.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Principal Investigator / Project Lead ({ledProjects.length})</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ledProjects.map((proj) => (
                  <Link
                    key={proj.id}
                    href={`/projects/${proj.id}`}
                    className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xs hover:border-blue-400 dark:hover:border-blue-600 transition-all space-y-2.5 block group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {proj.name}
                      </h4>
                      <ProjectStatusBadge status={proj.status} />
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                      {proj.description}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <span>Started: {proj.startDate}</span>
                      <span>{proj.memberIds.length} Members</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Projects Contributed To */}
          {memberProjects.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-zinc-500" />
                <span>Contributing Researcher ({memberProjects.length})</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {memberProjects.map((proj) => (
                  <Link
                    key={proj.id}
                    href={`/projects/${proj.id}`}
                    className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xs hover:border-blue-400 dark:hover:border-blue-600 transition-all space-y-2.5 block group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {proj.name}
                      </h4>
                      <ProjectStatusBadge status={proj.status} />
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                      {proj.description}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <span>Lead: {usersMap.get(proj.leadId)?.name || 'Lead'}</span>
                      <span>{proj.memberIds.length} Members</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {ledProjects.length === 0 && memberProjects.length === 0 && (
            <div className="p-8 bg-zinc-50 dark:bg-zinc-900 rounded-2xl text-center text-xs text-zinc-500">
              No active research projects assigned.
            </div>
          )}

        </div>
      )}

      {/* Tab 2: Activity Stream */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
          
          {/* Update Type Filter */}
          <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl text-xs w-fit">
            {['all', 'completed', 'working_on', 'blocked', 'decision'].map(t => (
              <button
                key={t}
                onClick={() => setActivityTypeFilter(t)}
                className={`px-3 py-1 rounded-lg font-medium capitalize transition-colors ${
                  activityTypeFilter === t
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                }`}
              >
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>

          {filteredUpdates.length === 0 ? (
            <div className="p-8 bg-zinc-50 dark:bg-zinc-900 rounded-2xl text-center text-xs text-zinc-500">
              No activity updates found matching this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredUpdates.map((upd) => {
                const project = upd.projectId ? projects.find(p => p.id === upd.projectId) : null;
                const isBlocked = upd.updateType === 'blocked';
                const isCompleted = upd.updateType === 'completed';

                return (
                  <div
                    key={upd.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isBlocked
                        ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
                        : isCompleted
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/60'
                        : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                          isBlocked
                            ? 'bg-rose-200 text-rose-800 dark:bg-rose-900 dark:text-rose-200'
                            : isCompleted
                            ? 'bg-emerald-200 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        }`}>
                          {upd.updateType.replace('_', ' ')}
                        </span>
                        {project && (
                          <Link
                            href={`/projects/${project.id}`}
                            className="font-semibold text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            {project.name}
                          </Link>
                        )}
                      </div>
                      <span className="text-[11px] text-zinc-400">
                        {new Date(upd.createdAt).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                      {upd.text}
                    </p>

                    {upd.tags && upd.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                        {upd.tags.map((tg, i) => (
                          <span key={i} className="text-[10px] text-zinc-500 font-mono">
                            #{tg}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* Tab 3: Uploaded Documents */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          {userDocuments.length === 0 ? (
            <div className="p-8 bg-zinc-50 dark:bg-zinc-900 rounded-2xl text-center text-xs text-zinc-500">
              No files or documents uploaded by this researcher.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {userDocuments.map((doc) => {
                const project = doc.projectId ? projects.find(p => p.id === doc.projectId) : null;
                return (
                  <div
                    key={doc.id}
                    className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xs space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                          <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white truncate">
                            {doc.name}
                          </h4>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400 whitespace-nowrap">
                          {(doc.size / 1024).toFixed(0)} KB
                        </span>
                      </div>

                      {doc.description && (
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                          {doc.description}
                        </p>
                      )}

                      {project && (
                        <div className="text-[11px] text-zinc-500">
                          Project: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{project.name}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                      <span className="text-[10px] text-zinc-400">
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </span>
                      {doc.dataUrl ? (
                        <a
                          href={doc.dataUrl}
                          download={doc.name}
                          className="flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </a>
                      ) : (
                        <span className="text-[10px] text-zinc-400">Stored</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
