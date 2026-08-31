'use client';

import React, { useState, useRef } from 'react';
import { useStore } from '@/lib/store';
import { UpdateType, VisibilityLevel, DocumentFile } from '@/types';
import { 
  Send, 
  Tag, 
  Link as LinkIcon, 
  Lock, 
  Users, 
  Building2, 
  AlertOctagon, 
  CheckCircle2, 
  Lightbulb, 
  Flame, 
  FileText, 
  HelpCircle,
  X,
  Plus,
  Shield,
  Paperclip,
  UploadCloud,
  FileCode,
  FileSpreadsheet,
  FileImage,
  FileArchive,
  File as FileGeneric
} from 'lucide-react';

interface QuickComposerProps {
  defaultProjectId?: string | null;
  onPostSuccess?: () => void;
}

export function QuickComposer({ defaultProjectId = null, onPostSuccess }: QuickComposerProps) {
  const { currentUser, projects, users, documents, uploadDocument, addUpdate } = useStore();

  const [text, setText] = useState('');
  const [updateType, setUpdateType] = useState<UpdateType>('working_on');
  const [projectId, setProjectId] = useState<string | null>(defaultProjectId);
  const [visibility, setVisibility] = useState<VisibilityLevel>('project');
  const [restrictedUserIds, setRestrictedUserIds] = useState<string[]>([]);
  
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  
  const [showLinks, setShowLinks] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [links, setLinks] = useState<{ title?: string; url: string }[]>([]);

  // Attached Document IDs state
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [showDocPicker, setShowDocPicker] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // When project changes, adjust default visibility if needed
  const handleProjectChange = (newProjId: string | null) => {
    setProjectId(newProjId);
    if (!newProjId && visibility === 'project') {
      setVisibility('organisation');
    } else if (newProjId && visibility === 'organisation') {
      setVisibility('project');
    }
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim().replace(/^#/, '');
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
    }
  };

  const handleAddLink = () => {
    if (linkUrl.trim()) {
      setLinks([...links, { title: linkTitle.trim() || undefined, url: linkUrl.trim() }]);
      setLinkTitle('');
      setLinkUrl('');
      setShowLinks(false);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleRemoveLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
  };

  const handleRemoveDoc = (docId: string) => {
    setSelectedDocIds(selectedDocIds.filter(id => id !== docId));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
      const newDoc = uploadDocument({
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        dataUrl,
        projectId: projectId || null,
        description: `Attached to update by ${currentUser.name}`,
      });
      setSelectedDocIds(prev => [...prev, newDoc.id]);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim()) return;

    setIsSubmitting(true);

    try {
      addUpdate({
        text: text.trim(),
        projectId: projectId || null,
        updateType,
        visibility,
        restrictedUserIds: visibility === 'restricted' ? restrictedUserIds : undefined,
        tags,
        links,
        documentIds: selectedDocIds,
      });

      // Reset form
      setText('');
      setTags([]);
      setLinks([]);
      setSelectedDocIds([]);
      setUpdateType('working_on');
      setFeedbackMsg('Update published in feed!');
      setTimeout(() => setFeedbackMsg(''), 3000);

      if (onPostSuccess) onPostSuccess();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedProject = projects.find(p => p.id === projectId);

  // Derive audience explanation for transparency
  const getAudienceExplanation = () => {
    switch (visibility) {
      case 'private_draft':
        return '🔒 Only you can see this draft update.';
      case 'project':
        if (selectedProject) {
          return `👥 Visible to members and leads of "${selectedProject.name}".`;
        }
        return '👥 Visible to members of the selected project.';
      case 'restricted':
        if (restrictedUserIds.length === 0) {
          return '⚠️ Visible only to you until you select recipients below.';
        }
        return `🛡️ Visible only to you and ${restrictedUserIds.length} chosen colleague(s).`;
      case 'organisation':
        return '🌐 Visible to all TUMCREATE researchers & staff.';
    }
  };

  const updateTypeOptions: { type: UpdateType; label: string; icon: any; color: string }[] = [
    { type: 'working_on', label: 'Working on', icon: FileText, color: 'hover:border-blue-400 text-blue-700 dark:text-blue-300 bg-blue-50/60 dark:bg-blue-950/40' },
    { type: 'completed', label: 'Completed', icon: CheckCircle2, color: 'hover:border-emerald-400 text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/40' },
    { type: 'blocked', label: 'Blocked', icon: AlertOctagon, color: 'hover:border-rose-400 text-rose-700 dark:text-rose-300 bg-rose-50/60 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800' },
    { type: 'decision', label: 'Decision', icon: Lightbulb, color: 'hover:border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/60 dark:bg-amber-950/40' },
    { type: 'opportunity', label: 'Opportunity', icon: Flame, color: 'hover:border-purple-400 text-purple-700 dark:text-purple-300 bg-purple-50/60 dark:bg-purple-950/40' },
    { type: 'general', label: 'General', icon: HelpCircle, color: 'hover:border-zinc-400 text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800' },
  ];

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm p-4 sm:p-5 transition-all">
      <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-xs overflow-hidden">
            {currentUser.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
            ) : (
              currentUser.name.charAt(0)
            )}
          </div>
          <div>
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Share Progress
            </span>
            <span className="text-xs text-zinc-400 ml-2 hidden sm:inline">
              Keep collaborators in sync with zero friction
            </span>
          </div>
        </div>

        {feedbackMsg && (
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full animate-in fade-in">
            {feedbackMsg}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
        {/* Main Textarea */}
        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                handleSubmit();
              }
            }}
            placeholder="What are you working on, what did you find, or what is currently blocked? (Press Ctrl+Enter to publish)"
            rows={3}
            className="w-full p-3 text-sm text-zinc-900 dark:text-zinc-100 bg-zinc-50/70 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700/80 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all resize-none placeholder:text-zinc-400"
          />
        </div>

        {/* Update Type Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mr-1">
            Type:
          </span>
          {updateTypeOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = updateType === opt.type;
            return (
              <button
                type="button"
                key={opt.type}
                onClick={() => setUpdateType(opt.type)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                  isSelected
                    ? `${opt.color} border-current shadow-xs scale-102 font-semibold`
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Project Selector & Audience Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {/* Project dropdown */}
          <div>
            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Associated Project
            </label>
            <select
              value={projectId || ''}
              onChange={(e) => handleProjectChange(e.target.value || null)}
              className="w-full px-2.5 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500"
            >
              <option value="">No Project (General Organisation Update)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Visibility / Audience Selector */}
          <div>
            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1 flex items-center justify-between">
              <span>Audience Visibility</span>
              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-normal">
                PRD Sec. 14
              </span>
            </label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as VisibilityLevel)}
              className="w-full px-2.5 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500"
            >
              {projectId && <option value="project">Project Members Only</option>}
              <option value="organisation">TUMCREATE Organisation (Public)</option>
              <option value="restricted">Restricted (Explicit Colleagues)</option>
              <option value="private_draft">Private Draft (Only Me)</option>
            </select>
          </div>
        </div>

        {/* Restricted Recipient Multi-Select (if Restricted chosen) */}
        {visibility === 'restricted' && (
          <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/80 text-xs">
            <p className="font-medium text-amber-900 dark:text-amber-200 mb-1.5 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-600" />
              Select Authorized Colleagues:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {users.filter(u => u.id !== currentUser.id).map(u => {
                const isChecked = restrictedUserIds.includes(u.id);
                return (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => {
                      if (isChecked) {
                        setRestrictedUserIds(restrictedUserIds.filter(id => id !== u.id));
                      } else {
                        setRestrictedUserIds([...restrictedUserIds, u.id]);
                      }
                    }}
                    className={`px-2 py-1 rounded text-xs transition-colors border ${
                      isChecked
                        ? 'bg-amber-600 text-white border-amber-600 font-medium'
                        : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {u.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Attached Documents Row */}
        {selectedDocIds.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {selectedDocIds.map((id) => {
              const doc = documents.find(d => d.id === id);
              if (!doc) return null;
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs border border-indigo-200 dark:border-indigo-800"
                >
                  <Paperclip className="w-3 h-3" />
                  <span className="font-medium truncate max-w-[160px]">{doc.name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDoc(id)}
                    className="hover:text-rose-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {/* Tags, Links & Attachments Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          {/* Active Tags */}
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs border border-zinc-200 dark:border-zinc-700"
            >
              #{tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="hover:text-rose-500"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

          {/* Active Links */}
          {links.map((link, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs border border-blue-200 dark:border-blue-800"
            >
              <LinkIcon className="w-3 h-3" />
              {link.title || link.url}
              <button
                type="button"
                onClick={() => handleRemoveLink(idx)}
                className="hover:text-rose-500"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

          {/* Tag Input */}
          <div className="inline-flex items-center gap-1">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="+ tag (Enter)"
              className="px-2 py-1 text-xs bg-transparent border border-dashed border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-blue-500 text-zinc-700 dark:text-zinc-300 w-24 placeholder:text-zinc-400"
            />
          </div>

          {/* Attach Link Button */}
          {!showLinks && (
            <button
              type="button"
              onClick={() => setShowLinks(true)}
              className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 px-2 py-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <LinkIcon className="w-3 h-3" />
              <span>Attach link</span>
            </button>
          )}

          {/* Attach File Button */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 px-2 py-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Paperclip className="w-3 h-3" />
            <span>Attach file</span>
          </button>

          {/* Select from Library Button */}
          <button
            type="button"
            onClick={() => setShowDocPicker(!showDocPicker)}
            className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 px-2 py-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <UploadCloud className="w-3 h-3" />
            <span>Pick from Library</span>
          </button>
        </div>

        {/* Library Document Picker Drawer */}
        {showDocPicker && (
          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                Attach Existing Research Documents:
              </span>
              <button
                type="button"
                onClick={() => setShowDocPicker(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {documents.map((doc) => {
                const isSelected = selectedDocIds.includes(doc.id);
                return (
                  <button
                    type="button"
                    key={doc.id}
                    onClick={() => {
                      if (isSelected) {
                        handleRemoveDoc(doc.id);
                      } else {
                        setSelectedDocIds([...selectedDocIds, doc.id]);
                      }
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-colors border ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-800 font-semibold text-indigo-900 dark:text-indigo-200'
                        : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50'
                    }`}
                  >
                    <span className="truncate">{doc.name}</span>
                    <span className="text-[10px] text-zinc-400 flex-shrink-0 ml-2">
                      {isSelected ? '✓ Attached' : '+ Attach'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Link Input Drawer */}
        {showLinks && (
          <div className="flex flex-col sm:flex-row items-center gap-2 p-2.5 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs">
            <input
              type="text"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Link title (e.g. Test Results Doc)"
              className="w-full sm:w-1/3 px-2 py-1 text-xs bg-white dark:bg-zinc-900 rounded border border-zinc-200 dark:border-zinc-700 focus:outline-none"
            />
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full sm:w-1/2 px-2 py-1 text-xs bg-white dark:bg-zinc-900 rounded border border-zinc-200 dark:border-zinc-700 focus:outline-none"
            />
            <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleAddLink}
                className="px-2.5 py-1 rounded bg-blue-600 text-white font-medium hover:bg-blue-700"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setShowLinks(false)}
                className="p-1 text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Transparency Box & Action Bar */}
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-normal">
            {getAudienceExplanation()}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="submit"
              disabled={!text.trim() || isSubmitting}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-xs transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Posting...' : 'Publish Update'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
