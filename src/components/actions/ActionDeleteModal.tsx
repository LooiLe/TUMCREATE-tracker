'use client';

import React from 'react';
import { ActionItem, User, WorkingArea } from '@/types';
import { Trash2, User as UserIcon, Layers, Calendar } from 'lucide-react';

interface ActionDeleteModalProps {
  action: ActionItem | null;
  users: User[];
  getAreaInfo: (areaId?: string) => WorkingArea | null | undefined;
  onClose: () => void;
  onConfirm: () => void;
}

export function ActionDeleteModal({
  action,
  users,
  getAreaInfo,
  onClose,
  onConfirm,
}: ActionDeleteModalProps) {
  if (!action) return null;

  const owner = users.find((u) => u.id === action.ownerId);
  const area = getAreaInfo(action.workingAreaId);

  return (
    <div
      className="fixed inset-0 z-70 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-inner">
            <Trash2 className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              Delete Action?
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Are you sure you want to delete this action? This will permanently remove the action from the tracker.
            </p>

            {/* Action Details Card */}
            <div className="mt-3.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-white leading-snug break-words">
                {action.title}
              </h4>
              {action.notes && (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                  {action.notes}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                {owner && (
                  <div className="flex items-center gap-1 text-zinc-600 dark:text-zinc-300 font-medium">
                    <UserIcon className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span>{owner.name}</span>
                  </div>
                )}
                {area && (
                  <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                    <Layers className="w-3 h-3 shrink-0" />
                    <span>{area.name}</span>
                  </div>
                )}
                {action.dueDate && (
                  <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                    <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span>Due: {action.dueDate}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm cursor-pointer transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Action</span>
          </button>
        </div>
      </div>
    </div>
  );
}
