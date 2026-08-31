'use client';

import React from 'react';
import { MilestoneStatus } from '@/types';
import { CheckCircle2, Clock, AlertCircle, Calendar } from 'lucide-react';

interface MilestoneStatusBadgeProps {
  status: MilestoneStatus;
  size?: 'sm' | 'md';
}

export function MilestoneStatusBadge({ status, size = 'sm' }: MilestoneStatusBadgeProps) {
  const getBadge = () => {
    switch (status) {
      case 'completed':
        return {
          label: 'Completed',
          icon: CheckCircle2,
          className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
        };
      case 'in_progress':
        return {
          label: 'In Progress',
          icon: Clock,
          className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
        };
      case 'delayed':
        return {
          label: 'Delayed',
          icon: AlertCircle,
          className: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 font-medium',
        };
      case 'upcoming':
      default:
        return {
          label: 'Upcoming',
          icon: Calendar,
          className: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
        };
    }
  };

  const badge = getBadge();
  const Icon = badge.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md font-medium border ${badge.className} ${
        size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      <Icon className={size === 'md' ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
      <span>{badge.label}</span>
    </span>
  );
}
