'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Update, User, Project, CollaborationSignalType, DocumentFile } from '@/types';
import { useStore } from '@/lib/store';
import { getVisibilityLabel } from '@/lib/permissions';
import { DocumentPreviewModal } from '@/components/documents/DocumentPreviewModal';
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
  Clock,
  Handshake,
  Sparkles,
  Send,
  X,
  MessageSquare,
  FileCode,
  FileSpreadsheet,
  FileImage,
  FileArchive,
  File as FileGeneric,
  Check,
  Paperclip
} from 'lucide-react';

interface UpdateCardProps {
  update: Update;
}

export function UpdateCard({ update }: UpdateCardProps) {
  const { 
    currentUser, 
    usersMap, 
    projectsMap, 
    documents,
    deleteUpdate, 
    resolveBlocker,
    addCollaborationSignal, 
    removeCollaborationSignal 
  } = useStore();

  const [showSignalModal, setShowSignalModal] = useState<CollaborationSignalType | null>(null);
  const [signalNote, setSignalNote] = useState('');

  // Blocker resolution modal state
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');

  // Document preview state
  const [selectedPreviewDoc, setSelectedPreviewDoc] = useState<DocumentFile | null>(null);

  const author = usersMap.get(update.authorId);
  const project = update.projectId ? projectsMap.get(update.projectId) : null;
  const isAuthor = currentUser.id === update.authorId;
  const isProjectLead = project ? project.leadId === currentUser.id : false;
  const isAdmin = currentUser.role === 'admin';
  const canResolveBlocker = isAuthor || isProjectLead || isAdmin;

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

  const getDocIcon = (mimeType: string, fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (mimeType.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      return <FileImage className="w-4 h-4 text-rose-500 flex-shrink-0" />;
    }
    if (mimeType.includes('pdf') || ext === 'pdf') {
      return <FileText className="w-4 h-4 text-red-500 flex-shrink-0" />;
    }
    if (['csv', 'xlsx', 'xls', 'json'].includes(ext)) {
      return <FileSpreadsheet className="w-4 h-4 text-emerald-500 flex-shrink-0" />;
    }
    if (['py', 'ts', 'tsx', 'js', 'cpp', 'c', 'vhd'].includes(ext)) {
      return <FileCode className="w-4 h-4 text-blue-500 flex-shrink-0" />;
    }
    return <FileGeneric className="w-4 h-4 text-zinc-500 flex-shrink-0" />;
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getTypeBadge = (type: Update['updateType']) => {
    if (type === 'blocked' && update.isResolved) {
      return {
        label: 'RESOLVED',
        icon: CheckCircle2,
        className: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-700 font-bold',
      };
    }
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
  const isResolved = update.isResolved;
  const resolver = update.resolvedBy ? usersMap.get(update.resolvedBy) : null;

  // Lookup attached documents
  const attachedDocs = (update.documentIds || [])
    .map(docId => documents.find(d => d.id === docId))
    .filter((d): d is DocumentFile => Boolean(d));

  return (
    <article
      className={`rounded-2xl border transition-all p-4 sm:p-5 bg-white dark:bg-zinc-900 ${
        isBlocked && !isResolved
          ? 'border-rose-300 dark:border-rose-800 shadow-sm bg-rose-50/20 dark:bg-rose-950/10'
          : isBlocked && isResolved
          ? 'border-emerald-200 dark:border-emerald-900/60 shadow-xs bg-emerald-50/10 dark:bg-emerald-950/10'
          : 'border-zinc-200 dark:border-zinc-800 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      {/* Blocker Alert Banner (PRD Section 16 Story 2: Non-color-only distinction) */}
      {isBlocked && !isResolved && (
        <div className="mb-3 px-3 py-2 rounded-xl bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 flex items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-1.5 font-bold tracking-wide uppercase">
            <AlertOctagon className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>Active Research Blocker</span>
          </div>
          {canResolveBlocker && (
            <button
              onClick={() => {
                setResolutionNote('');
                setShowResolveModal(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors cursor-pointer flex-shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark Resolved</span>
            </button>
          )}
        </div>
      )}

      {/* Resolved Blocker Banner */}
      {isBlocked && isResolved && (
        <div className="mb-3 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-emerald-900 dark:text-emerald-200">
          <div className="flex items-center gap-1.5 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Blocker Resolved</span>
            <span className="font-normal text-zinc-500 dark:text-zinc-400">
              by {resolver?.name || 'Colleague'}
            </span>
          </div>
          {update.resolutionNote && (
            <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300 italic">
              &ldquo;{update.resolutionNote}&rdquo;
            </span>
          )}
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

      {/* Attached Research Documents (PRD Section 9.2 & Section 18.1) */}
      {attachedDocs.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
            <Paperclip className="w-3 h-3" />
            <span>Attached Research Artifacts ({attachedDocs.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {attachedDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedPreviewDoc(doc)}
                className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 hover:bg-zinc-100/90 dark:bg-zinc-800/40 dark:hover:bg-zinc-800/80 transition-all text-left group cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {getDocIcon(doc.mimeType, doc.name)}
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate block group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {doc.name}
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      {formatSize(doc.size)}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  Preview &rarr;
                </span>
              </button>
            ))}
          </div>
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

      {/* Active Peer Collaboration Signals (PRD Section 5.1 & Section 22/23) */}
      {update.signals && update.signals.length > 0 && (
        <div className="mt-3.5 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
          <div className="text-[10px] uppercase font-bold text-zinc-400 dark:text-zinc-500 tracking-wider">
            Peer Collaboration & Assistance Signals
          </div>
          <div className="space-y-1.5">
            {update.signals.map((sig) => {
              const sigUser = usersMap.get(sig.userId);
              const isMe = sig.userId === currentUser.id;
              const isHelp = sig.type === 'offer_help';
              const isContext = sig.type === 'relevant_context';
              const isKudos = sig.type === 'kudos';

              return (
                <div
                  key={sig.id}
                  className={`p-2 rounded-xl text-xs flex items-start justify-between gap-2.5 transition-colors ${
                    isHelp
                      ? 'bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-900/40 text-purple-950 dark:text-purple-200'
                      : isContext
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 text-amber-950 dark:text-amber-200'
                      : 'bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/40 text-emerald-950 dark:text-emerald-200'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <span className="text-base leading-none mt-0.5 flex-shrink-0">
                      {isHelp ? '🤝' : isContext ? '💡' : '👏'}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-[11px] truncate">
                          {sigUser?.name || 'Researcher'}
                        </span>
                        <span className="text-[10px] opacity-75">
                          {isHelp ? 'offered assistance' : isContext ? 'shared context' : 'acknowledged'}
                        </span>
                        {isMe && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-black/10 dark:bg-white/10 font-semibold">
                            You
                          </span>
                        )}
                      </div>
                      {sig.note && (
                        <p className="text-[11px] opacity-90 leading-relaxed break-words font-medium">
                          &ldquo;{sig.note}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  {isMe && (
                    <button
                      onClick={() => removeCollaborationSignal(update.id, sig.id)}
                      title="Remove your signal"
                      className="p-1 text-zinc-400 hover:text-rose-600 rounded transition-colors flex-shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Collaboration Action Bar */}
      <div className="mt-3.5 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 flex-wrap text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Offer Help Button */}
          <button
            onClick={() => {
              setSignalNote('');
              setShowSignalModal('offer_help');
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-900/50 transition-colors cursor-pointer"
          >
            <Handshake className="w-3.5 h-3.5" />
            <span>🤝 Offer Help</span>
          </button>

          {/* Share Context Button */}
          <button
            onClick={() => {
              setSignalNote('');
              setShowSignalModal('relevant_context');
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-900/50 transition-colors cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>💡 Add Context</span>
          </button>

          {/* Kudos / Great Outcome Button */}
          <button
            onClick={() => {
              addCollaborationSignal(update.id, 'kudos');
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-900/50 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>👏 Great Progress</span>
          </button>
        </div>
      </div>

      {/* Collaboration Signal Note Modal */}
      {showSignalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs" onClick={() => setShowSignalModal(null)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl max-w-md w-full z-10 space-y-4 animate-in fade-in zoom-in-95 duration-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">
                  {showSignalModal === 'offer_help' ? '🤝' : '💡'}
                </span>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {showSignalModal === 'offer_help' ? 'Offer Assistance to Colleague' : 'Share Related Context / Resource'}
                </h3>
              </div>
              <button
                onClick={() => setShowSignalModal(null)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-500">
              {showSignalModal === 'offer_help'
                ? `Let ${author?.name || 'author'} know how you can assist on this blocker or work stream.`
                : `Share relevant papers, previous lab notes, or code links for this update.`}
            </p>

            <textarea
              rows={3}
              autoFocus
              value={signalNote}
              onChange={(e) => setSignalNote(e.target.value)}
              placeholder={
                showSignalModal === 'offer_help'
                  ? 'e.g. I have experience with this issue on the test bench. Let us sync at Level 10 lab.'
                  : 'e.g. Related to the 2025 IEEE paper dataset on fast-charging degradation.'
              }
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSignalModal(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  addCollaborationSignal(update.id, showSignalModal, signalNote);
                  setShowSignalModal(null);
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-xs cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Signal</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Blocker Resolution Modal (PRD Section 16 Story 2 & Section 19.1) */}
      {showResolveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs" onClick={() => setShowResolveModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl max-w-md w-full z-10 space-y-4 animate-in fade-in zoom-in-95 duration-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Resolve Research Blocker
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Mark this obstacle as addressed and record resolution context
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowResolveModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200/60 dark:border-zinc-700/60 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300 block mb-0.5">
                Blocker Summary:
              </span>
              <p className="text-zinc-600 dark:text-zinc-400 line-clamp-2 italic">
                &ldquo;{update.text}&rdquo;
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Resolution Summary / Solution Note
              </label>
              <textarea
                rows={3}
                autoFocus
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="e.g. Swapped to secondary CAN transceiver bus B; driver patch merged into dev branch."
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resolveBlocker(update.id, resolutionNote, currentUser.id);
                  setShowResolveModal(false);
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm Resolution</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        document={selectedPreviewDoc}
        authorName={selectedPreviewDoc ? (usersMap.get(selectedPreviewDoc.uploadedBy)?.name || 'Researcher') : undefined}
        onClose={() => setSelectedPreviewDoc(null)}
      />
    </article>
  );
}
