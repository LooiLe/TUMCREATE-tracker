export type UserRole = 'pi' | 'research_fellow' | 'research_engineer' | 'research_associate' | 'research_assistant' | 'intern';

export const ROLE_LABELS: Record<UserRole, string> = {
  pi: 'Principal Investigator (PI)',
  research_fellow: 'Research Fellow',
  research_engineer: 'Research Engineer',
  research_associate: 'Research Associate',
  research_assistant: 'Research Assistant',
  intern: 'Research Intern',
};

export type AvailabilityStatus = 'active' | 'vacation' | 'sick' | 'away' | 'on_leave';

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, { label: string; color: string; badgeClass: string }> = {
  active: {
    label: 'Active',
    color: '#10B981',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
  vacation: {
    label: 'Vacation',
    color: '#F59E0B',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  },
  sick: {
    label: 'Sick Leave',
    color: '#EF4444',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  },
  away: {
    label: 'Away / Off-site',
    color: '#6366F1',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
  },
  on_leave: {
    label: 'On Leave',
    color: '#8B5CF6',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
  },
};

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isAdministrator?: boolean;
  availabilityStatus: AvailabilityStatus;
  availabilityNote?: string;
  returnDate?: string; // YYYY-MM-DD
  avatarUrl?: string;
  title?: string;
  location?: string;
  bio?: string;
  skills?: string[];
  password?: string;
  createdAt?: string;
  primaryWorkingAreaId?: string;
  workingAreaIds?: string[]; // Multiple working areas (or General Leadership); minimally 1
  isResigned?: boolean;
  resignedDate?: string; // YYYY-MM-DD
  resignationReason?: string;
  contributionsSummary?: string;
}

export const GENERAL_LEADERSHIP_ID = 'general';

export interface WorkingArea {
  id: string;
  name: string;
  isActive: boolean;
  displayOrder: number;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export type ActionPriority = 'low' | 'medium' | 'high' | 'urgent';

export const PRIORITY_CONFIG: Record<ActionPriority, { label: string; badgeClass: string; order: number }> = {
  urgent: {
    label: 'Urgent',
    badgeClass: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/40 dark:text-red-300 dark:border-red-800',
    order: 1,
  },
  high: {
    label: 'High',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
    order: 2,
  },
  medium: {
    label: 'Medium',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800',
    order: 3,
  },
  low: {
    label: 'Low',
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    order: 4,
  },
};

export type ActionStatus = 'todo' | 'in_progress' | 'blocked' | 'completed' | 'expired';

export const ACTION_STATUS_CONFIG: Record<ActionStatus, { label: string; badgeClass: string }> = {
  todo: {
    label: 'To Do',
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
  in_progress: {
    label: 'In Progress',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  },
  blocked: {
    label: 'Blocked',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
  expired: {
    label: 'Expired',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
  },
};

export type ActionCategory = 'research' | 'non_research';
export type NonResearchSubCategory = 'General' | 'Activity' | 'Collaboration';

export const NON_RESEARCH_SUBCATEGORY_CONFIG: Record<
  NonResearchSubCategory,
  { label: string; badgeClass: string; color: string }
> = {
  General: {
    label: 'General',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    color: '#64748B',
  },
  Activity: {
    label: 'Activity',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    color: '#F59E0B',
  },
  Collaboration: {
    label: 'Collaboration',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    color: '#8B5CF6',
  },
};

export interface ActionItem {
  id: string;
  title: string;
  notes?: string;
  ownerId: string;
  category?: ActionCategory;
  subCategory?: NonResearchSubCategory;
  workingAreaId?: string;
  priority: ActionPriority;
  status: ActionStatus;
  dueDate?: string; // YYYY-MM-DD
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  completedBy?: string;
  completionComment?: string;
  completionOutput?: string;
  checkpointId?: string; // Target milestone checkpoint ID
  milestoneId?: string; // Parent milestone ID
  contributionPercentage?: number; // Contribution percentage (1-100) towards checkpoint
}

export type KPIStatus = 'not_started' | 'on_track' | 'at_risk' | 'completed';

export const KPI_STATUS_CONFIG: Record<KPIStatus, { label: string; badgeClass: string }> = {
  not_started: {
    label: 'Not Started',
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
  on_track: {
    label: 'On Track',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
  at_risk: {
    label: 'At Risk',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  },
};

export interface KPI {
  id: string;
  name: string;
  description?: string;
  targetOutcome: string;
  unit?: string;
  ownerId?: string;
  status: KPIStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type MilestoneStatus = 'upcoming' | 'in_progress' | 'blocked' | 'completed';

export const MILESTONE_STATUS_CONFIG: Record<MilestoneStatus, { label: string; badgeClass: string }> = {
  upcoming: {
    label: 'Upcoming',
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
  in_progress: {
    label: 'In Progress',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  },
  blocked: {
    label: 'Blocked',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
};

export interface MilestoneCheckpoint {
  id: string;
  name: string;
  description?: string;
  targetDate?: string; // YYYY-MM-DD
  isCompleted: boolean;
  completedAt?: string;
  completedBy?: string;
}

export interface Milestone {
  id: string;
  kpiId: string;
  name: string;
  description?: string;
  workingAreaId?: string;
  ownerId?: string;
  schedule?: string; // e.g. "Year 1 – Year 3 (Stage 1)"
  targetDate?: string; // YYYY-MM-DD
  status: MilestoneStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  checkpoints?: MilestoneCheckpoint[];
}

export interface CalendarCategory {
  id: string;
  name: string;
  colour: string; // Hex color (e.g. #3B82F6)
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'weekdays' | 'custom';
export type RecurrenceEndType = 'never' | 'until_date' | 'count';

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  interval?: number; // e.g. repeat every 2 weeks (defaults to 1)
  daysOfWeek?: number[]; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  endType?: RecurrenceEndType; // 'never' | 'until_date' | 'count'
  endDate?: string; // YYYY-MM-DD
  count?: number; // max occurrences
}

export interface CalendarEvent {
  id: string;
  title: string;
  categoryId: string;
  startAt: string; // ISO String
  endAt: string; // ISO String
  allDay: boolean;
  location?: string;
  meetingUrl?: string;
  description?: string;
  participantIds: string[];
  reminderAt?: string;
  recurrence?: RecurrenceRule;
  recurringEventId?: string; // ID of master event if this is a single modified instance
  originalStartTime?: string; // ISO string of original occurrence time if this is an override
  exceptionDates?: string[]; // Array of YYYY-MM-DD dates skipped/deleted in this series
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type QuestionPriority = 'low' | 'medium' | 'high' | 'urgent';
export type QuestionStatus = 'open' | 'in_discussion' | 'answered' | 'resolved';

export const QUESTION_STATUS_CONFIG: Record<QuestionStatus, { label: string; badgeClass: string }> = {
  open: {
    label: 'Open',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  },
  in_discussion: {
    label: 'In Discussion',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  },
  answered: {
    label: 'Answered',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
  },
  resolved: {
    label: 'Resolved',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
};

export interface Question {
  id: string;
  title: string;
  details: string;
  askerId: string;
  workingAreaId?: string;
  actionId?: string;
  milestoneId?: string;
  priority: QuestionPriority;
  status: QuestionStatus;
  acceptedAnswerId?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface QuestionAnswer {
  id: string;
  questionId: string;
  authorId: string;
  body: string;
  isAccepted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'assignment'
  | 'status_change'
  | 'blocker'
  | 'answer'
  | 'resolved'
  | 'event'
  | 'reminder'
  | 'system';

export interface AppNotification {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  targetType: 'action' | 'milestone' | 'kpi' | 'question' | 'event' | 'system';
  targetId?: string;
  isRead: boolean;
  createdAt: string;
  readAt?: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  action: string;
  targetType: 'action' | 'milestone' | 'kpi' | 'calendar_category' | 'event' | 'question' | 'user' | 'working_area' | 'system';
  targetId: string;
  details?: string;
  timestamp: string;
}

export interface CompletionHistoryEntry {
  id: string;
  actionId: string;
  actorId: string;
  status: ActionStatus;
  comment?: string;
  output?: string;
  completedAt: string;
  reopenedAt?: string;
  createdAt: string;
}

export type TimelineRecordType = 'action' | 'milestone' | 'question' | 'event' | 'expired_action';

export interface TimelineRecord {
  id: string;
  type: TimelineRecordType;
  title: string;
  date: string; // ISO string or YYYY-MM-DD
  quarter: string; // e.g. "2026-Q3"
  actorId?: string; // owner or actor
  participantIds?: string[]; // participants for events or multi-user records
  workingAreaId?: string;
  category?: ActionCategory;
  subCategory?: NonResearchSubCategory;
  details?: string;
  comment?: string;
  output?: string;
  rawRecord: ActionItem | Milestone | Question | CalendarEvent;
  linkUrl: string;
}

export const TIMELINE_TYPE_CONFIG: Record<
  TimelineRecordType,
  { label: string; badgeClass: string; iconName: string; color: string }
> = {
  action: {
    label: 'Action Completed',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    iconName: 'CheckSquare',
    color: '#10B981',
  },
  expired_action: {
    label: 'Expired / Invalid',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
    iconName: 'AlertOctagon',
    color: '#EF4444',
  },
  milestone: {
    label: 'Milestone Reached',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
    iconName: 'Target',
    color: '#3B82F6',
  },
  question: {
    label: 'Blocker Resolved',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
    iconName: 'HelpCircle',
    color: '#8B5CF6',
  },
  event: {
    label: 'Past Event / Meeting',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    iconName: 'Calendar',
    color: '#F59E0B',
  },
};

/**
 * Checks if a category name, ID, or subcategory matches "TUMC - Internal"
 * (case-insensitive, normalizing Unicode dashes and multiple spaces).
 */
export function isTumcInternalCategory(name?: string | null): boolean {
  if (!name) return false;
  const normalized = name
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return normalized === 'tumc - internal' || normalized === 'tumc-internal';
}
