'use client';

import React from 'react';
import { DocumentFile, User } from '@/types';
import { 
  FileText, 
  FileCode, 
  FileSpreadsheet, 
  FileImage, 
  FileArchive, 
  File as FileGeneric, 
  Download, 
  X, 
  Eye, 
  Clock, 
  User as UserIcon, 
  Tag 
} from 'lucide-react';

interface DocumentPreviewModalProps {
  document: DocumentFile | null;
  authorName?: string;
  onClose: () => void;
}

export function DocumentPreviewModal({ document, authorName, onClose }: DocumentPreviewModalProps) {
  if (!document) return null;

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (mimeType: string, fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (mimeType.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) {
      return <FileImage className="w-6 h-6 text-rose-500 flex-shrink-0" />;
    }
    if (mimeType.includes('pdf') || ext === 'pdf') {
      return <FileText className="w-6 h-6 text-red-500 flex-shrink-0" />;
    }
    if (['csv', 'xlsx', 'xls', 'json'].includes(ext) || mimeType.includes('csv') || mimeType.includes('json')) {
      return <FileSpreadsheet className="w-6 h-6 text-emerald-500 flex-shrink-0" />;
    }
    if (['py', 'ts', 'tsx', 'js', 'cpp', 'c', 'h', 'v', 'vhd'].includes(ext)) {
      return <FileCode className="w-6 h-6 text-blue-500 flex-shrink-0" />;
    }
    if (['zip', 'tar', 'gz', '7z'].includes(ext)) {
      return <FileArchive className="w-6 h-6 text-amber-500 flex-shrink-0" />;
    }
    return <FileGeneric className="w-6 h-6 text-zinc-500 flex-shrink-0" />;
  };

  const handleDownload = () => {
    if (document.dataUrl) {
      const a = window.document.createElement('a');
      a.href = document.dataUrl;
      a.download = document.name;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
    } else {
      // Create mock blob for download
      const blob = new Blob([`TUMCREATE Research Document: ${document.name}\n\nDescription: ${document.description || 'N/A'}`], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = document.name;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-800/30">
          <div className="flex items-center gap-3 min-w-0">
            {getFileIcon(document.mimeType, document.name)}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {document.name}
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                <span>{formatSize(document.size)}</span>
                <span>&bull;</span>
                <span>Uploaded {new Date(document.createdAt).toLocaleDateString('en-SG', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                {authorName && (
                  <>
                    <span>&bull;</span>
                    <span>by {authorName}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {document.description && (
            <div className="bg-zinc-50 dark:bg-zinc-800/60 rounded-xl p-3.5 border border-zinc-200/60 dark:border-zinc-700/60">
              <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block mb-1">
                Context & Notes
              </span>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {document.description}
              </p>
            </div>
          )}

          {document.mimeType.startsWith('image/') && document.dataUrl ? (
            <div className="flex justify-center bg-zinc-950/10 dark:bg-zinc-950/40 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src={document.dataUrl} 
                alt={document.name} 
                className="max-h-80 object-contain rounded-lg"
              />
            </div>
          ) : (
            <div className="bg-zinc-50 dark:bg-zinc-950/50 rounded-2xl p-8 border border-zinc-200 dark:border-zinc-800 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center mx-auto text-blue-600 dark:text-blue-400">
                <FileText className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{document.name}</h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Format: {document.mimeType || 'Application File'} &bull; Size: {formatSize(document.size)}
                </p>
              </div>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto leading-relaxed">
                Institutional research artifact. Click Download above to open or inspect in your local research environment.
              </p>
            </div>
          )}

          {/* Tags */}
          {document.tags && document.tags.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-2">
              <span className="text-[11px] text-zinc-400 font-medium">Tags:</span>
              {document.tags.map(t => (
                <span key={t} className="text-xs px-2.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-semibold border border-zinc-200/50 dark:border-zinc-700/50">
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
