'use client';

import React from 'react';
import Link from 'next/link';
import { Update, User, Project } from '@/types';
import { useStore } from '@/lib/store';
import { getVisibilityLabel } from '@/lib/permissions';
import { 
  AlertOctagon, 
  CheckCircle2, 
  Lightbulb, 
  Flame, 
  FileText, 
  HelpCircle,
  ExternalLink,
  Lock,
  Users,
  Building2,
  Globe,
  Shield,
  Trash2,
  Clock
} from 'lucide-react';

interface UpdateCardProps {
  update: Update;
}

export function UpdateCard({ update }: UpdateCardProps) {
  const { currentUser, usersMap, projectsMap, deleteUpdate } = useStore();

  const author = usersMap.get(update.authorId);
  const project = update.projectId ? projectsMap.get(update.projectId) : null;
  const isAuthor = currentUser.id === update.authorId;

  // Format relative & absolute date
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-SG', { month: 'short', day: 'numeric' });
  };

  const getTypeBadge = (type: Update['updateType']) => {
    switch (type) {
      case 'working_on':
        return {
          label: 'Working on',
          icon: FileText,
          className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
        };
      case 'completed':
        return {
          label: 'Completed',
          icon: CheckCircle2,
          className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
        };
      case 'blocked':
        return {
          label: 'BLOCKED',
          icon: AlertOctagon,
          className: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-700 font-bold',
        };
      case 'decision':
        return {
          label: 'Decision',
          icon: Lightbulb,
          className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
        };
      case 'opportunity':
        return {
          label: 'Opportunity',
          icon: Flame,
          className: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
        };
      default:
        return {
          label: 'Update',
          icon: HelpCircle,
          className: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
        };
    }
  };

  const getVisibilityIcon = (visibility: Update['visibility']) => {
    switch (visibility) {
      case 'private_draft':
        return Lock;
      case 'project':
        return Users;
      case 'team':
        return Building2;
      case 'restricted':
        return Shield;
      case 'organisation':
        return Globe;
    }
  };

  const typeConfig = getTypeBadge(update.updateType);
  const TypeIcon = typeConfig.icon;
  const VisIcon = getVisibilityIcon(update.visibility);
  const isBlocked = update.updateType === 'blocked';

  return (
    <article
      className={`rounded-2xl border transition-all p-4 sm:p-5 bg-white dark:bg-zinc-900 ${
        isBlocked
          ? 'border-rose-300 dark:border-rose-800 shadow-sm bg-rose-50/20 dark:bg-rose-950/10'
          : 'border-zinc-200 dark:border-zinc-800 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      {/* Blocker Alert Banner (PRD Section 16 Story 2: Non-color-only distinction) */}
      {isBlocked && (
        <div className="mb-3 px-3 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 flex items-center justify-between text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-1.5 font-bold tracking-wide uppercase">
            <AlertOctagon className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>Active Research Blocker Surfaced</span>
          </div>
          <span className="text-[11px] font-normal opacity-90 hidden sm:inline">
            Assistance or coordination needed
          </span>
        </div>
      )}

      {/* Header: Author Info + Status Badge + Actions */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center text-xs font-semibold text-zinc-700 dark:text-zinc-200 overflow-hidden flex-shrink-0">
            {author?.avatarUrl ? (
              <img src={author.avatarUrl} alt={author.name} className="w-full h-full object-cover" />
            ) : (
              author?.name.charAt(0) || '?'
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {author?.name || 'Unknown Author'}
              </span>
              <span className="text-xs text-zinc-400">·</span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-zinc-400" />
                {formatTime(update.createdAt)}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              {author?.title || author?.institutionalId}
            </p>
          </div>
        </div>

        {/* Badges & Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Update Type Badge */}
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${typeConfig.className}`}
          >
            <TypeIcon className="w-3.5 h-3.5" />
            {typeConfig.label}
          </span>

          {/* Delete Button for Author */}
          {isAuthor && (
            <button
              onClick={() => deleteUpdate(update.id)}
              title="Delete update"
              className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Project & Audience Meta Bar */}
      <div className="mt-2.5 flex items-center gap-2 flex-wrap text-xs">
        {project ? (
          <Link
            href={`/projects/${project.id}`}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 dark:text-blue-300 font-medium transition-colors border border-blue-200/60 dark:border-blue-800/60"
          >
            📁 {project.name}
          </Link>
        ) : (
          <span className="text-zinc-400 text-xs italic">General update</span>
        )}

        <span
          title={`Visibility: ${getVisibilityLabel(update.visibility)}`}
          className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800/80"
        >
          <VisIcon className="w-3 h-3 text-zinc-400" />
          <span className="capitalize">{update.visibility.replace('_', ' ')}</span>
        </span>
      </div>

      {/* Update Body Text */}
      <div className="mt-3 text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap break-words">
        {update.text}
      </div>

      {/* Attached Links */}
      {update.links && update.links.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {update.links.map((link, idx) => (
            <a
              key={idx}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-900 transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>{link.title || link.url}</span>
            </a>
          ))}
        </div>
      )}

      {/* Tags Chips */}
      {update.tags && update.tags.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/60 flex flex-wrap gap-1.5">
          {update.tags.map((tag) => (
            <span
              key={tag}
              className="text-[11px] text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
