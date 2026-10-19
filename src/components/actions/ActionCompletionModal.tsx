'use client';

import React, { useState } from 'react';
import { ActionItem, User } from '@/types';
import { CheckCircle2 } from 'lucide-react';

interface ActionCompletionModalProps {
  action: ActionItem | null;
  users: User[];
  onClose: () => void;
  onConfirm: (withNote: boolean, note: string, output: string) => void;
}

export function ActionCompletionModal({
  action,
  users,
  onClose,
  onConfirm,
}: ActionCompletionModalProps) {
  const [completionNote, setCompletionNote] = useState('');
  const [completionOutput, setCompletionOutput] = useState('');

  if (!action) return null;

  const owner = users.find((u) => u.id === action.ownerId);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              Complete Action
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Record optional progress notes and deliverables for quarterly project tracking.
            </p>
          </div>
        </div>

        <div className="mt-4 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200/70 dark:border-zinc-800 text-xs mb-4">
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">{action.title}</span>
          <div className="text-zinc-500 dark:text-zinc-400 text-[11px] mt-0.5">
            Assigned to {owner ? owner.name : 'Member'}
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Progress Note / Accomplishment (Optional)
            </label>
            <textarea
              rows={3}
              value={completionNote}
              onChange={(e) => setCompletionNote(e.target.value)}
              placeholder="e.g. Completed benchmark testing and verified <18ms latency across test cases..."
              className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Output / Deliverable Link (Optional)
            </label>
            <input
              type="text"
              value={completionOutput}
              onChange={(e) => setCompletionOutput(e.target.value)}
              placeholder="e.g. PR #48, Report PDF v1.2, or test suite log URL"
              className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onConfirm(false, '', '')}
                className="w-full sm:w-auto px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg"
              >
                Complete without Note
              </button>
              <button
                type="button"
                onClick={() => onConfirm(true, completionNote, completionOutput)}
                className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
              >
                Save & Complete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
