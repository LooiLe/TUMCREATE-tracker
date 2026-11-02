'use client';

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode, useMemo } from 'react';
import {
  User,
  WorkingArea,
  ActionItem,
  ActionPriority,
  ActionStatus,
  ActionCategory,
  NonResearchSubCategory,
  KPI,
  KPIStatus,
  Milestone,
  MilestoneStatus,
  MilestoneCheckpoint,
  CalendarCategory,
  CalendarEvent,
  Question,
  QuestionPriority,
  QuestionStatus,
  QuestionAnswer,
  AppNotification,
  AuditLogEntry,
  AvailabilityStatus,
  CompletionHistoryEntry,
  TimelineRecord,
  TimelineRecordType,
  isTumcInternalCategory,
} from '@/types';
import {
  INITIAL_USERS,
  INITIAL_WORKING_AREAS,
  INITIAL_ACTIONS,
  INITIAL_KPIS,
  INITIAL_MILESTONES,
  INITIAL_CALENDAR_CATEGORIES,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_QUESTIONS,
  INITIAL_QUESTION_ANSWERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_AUDIT_LOGS,
} from './mock-data';

interface StoreContextType {
  currentUser: User;
  setCurrentUser: (user: User) => void;
  signOut: () => void;
  isAuthenticated: boolean;
  isLoaded: boolean;
  users: User[];
  addUser: (user: User) => void;
  updateUser: (userId: string, partial: Partial<User>) => void;
  updateAvailabilityStatus: (status: AvailabilityStatus, note?: string, returnDate?: string) => void;
  updateMemberAvailability: (userId: string, status: AvailabilityStatus, note?: string, returnDate?: string) => void;
  markMemberResigned: (userId: string, data: { resignedDate: string; resignationReason?: string; contributionsSummary?: string }) => void;
  reinstateMember: (userId: string) => void;

  workingAreas: WorkingArea[];
  createWorkingArea: (name: string, description?: string) => void;
  updateWorkingArea: (id: string, name: string, description?: string, isActive?: boolean) => void;
  deleteWorkingArea: (id: string) => void;

  actions: ActionItem[];
  createAction: (
    data: {
      title: string;
      notes?: string;
      ownerId: string;
      category?: ActionCategory;
      subCategory?: NonResearchSubCategory;
      workingAreaId?: string;
      priority: ActionPriority;
      status?: ActionStatus;
      dueDate?: string;
      checkpointId?: string;
      milestoneId?: string;
      contributionPercentage?: number;
    },
    options?: { sendEmailAlert?: boolean }
  ) => ActionItem;
  updateAction: (
    id: string,
    partial: Partial<ActionItem>,
    options?: { sendEmailAlert?: boolean }
  ) => void;
  completeAction: (id: string, comment?: string, output?: string) => void;
  reopenAction: (id: string) => void;
  toggleActionComplete: (id: string) => void;
  deleteAction: (id: string) => void;
  completionHistory: CompletionHistoryEntry[];
  getCheckpointActionProgress: (checkpointId: string) => {
    totalAllocated: number;
    completedPercentage: number;
    progressPercentage: number;
    linkedActions: ActionItem[];
  };

  getTimelineRecords: (quarter?: string) => TimelineRecord[];
  getTimelineQuarters: () => string[];

  kpis: KPI[];
  createKPI: (data: {
    name: string;
    description?: string;
    targetOutcome: string;
    unit?: string;
    ownerId?: string;
    status?: KPIStatus;
  }) => KPI;
  updateKPI: (id: string, partial: Partial<KPI>) => void;
  deleteKPI: (id: string) => void;

  milestones: Milestone[];
  createMilestone: (data: {
    kpiId: string;
    name: string;
    description?: string;
    workingAreaId?: string;
    ownerId?: string;
    schedule?: string;
    targetDate?: string;
    status?: MilestoneStatus;
  }) => Milestone;
  updateMilestone: (id: string, partial: Partial<Milestone>) => void;
  toggleMilestoneComplete: (id: string) => void;
  deleteMilestone: (id: string) => void;
  addMilestoneCheckpoint: (milestoneId: string, data: { name: string; description?: string; targetDate?: string }) => void;
  updateMilestoneCheckpoint: (milestoneId: string, checkpointId: string, partial: Partial<MilestoneCheckpoint>) => void;
  deleteMilestoneCheckpoint: (milestoneId: string, checkpointId: string) => void;
  toggleMilestoneCheckpoint: (milestoneId: string, checkpointId: string) => void;
  getIndividualKPIProgress: (milestoneId: string) => { percentage: number; totalCheckpoints: number; completedCheckpoints: number; status: MilestoneStatus };
  getKPIProgress: (kpiId: string) => { percentage: number; total: number; completed: number; status: KPIStatus };
  reorderMilestone: (workingAreaId: string, sourceMilestoneId: string, targetMilestoneId: string) => void;
  moveMilestone: (workingAreaId: string, milestoneId: string, direction: 'up' | 'down') => void;
  reorderMilestoneCheckpoint: (milestoneId: string, sourceCpId: string, targetCpId: string) => void;
  moveMilestoneCheckpoint: (milestoneId: string, checkpointId: string, direction: 'up' | 'down') => void;

  calendarCategories: CalendarCategory[];
  createCalendarCategory: (name: string, colour: string) => CalendarCategory;
  updateCalendarCategory: (id: string, partial: Partial<CalendarCategory>) => void;

  calendarEvents: CalendarEvent[];
  createCalendarEvent: (data: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>) => CalendarEvent;
  updateCalendarEvent: (id: string, partial: Partial<CalendarEvent>) => void;
  deleteCalendarEvent: (id: string) => void;
  deleteRecurringOccurrence: (eventId: string, dateStr: string) => void;
  deleteRecurringFromDate: (eventId: string, dateStr: string) => void;

  questions: Question[];
  createQuestion: (data: {
    title: string;
    details: string;
    priority: QuestionPriority;
    workingAreaId?: string;
    actionId?: string;
    milestoneId?: string;
  }) => Question;
  updateQuestion: (id: string, partial: Partial<Question>) => void;
  resolveQuestion: (id: string, acceptedAnswerId?: string) => void;
  reopenQuestion: (id: string) => void;
  deleteQuestion: (id: string) => void;

  questionAnswers: QuestionAnswer[];
  addQuestionAnswer: (questionId: string, body: string) => QuestionAnswer;
  acceptQuestionAnswer: (questionId: string, answerId: string) => void;

  notifications: AppNotification[];
  unreadNotificationsCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notif: Omit<AppNotification, 'id' | 'createdAt' | 'isRead'>) => void;

  auditLogs: AuditLogEntry[];
  logAudit: (entry: { action: string; targetType: AuditLogEntry['targetType']; targetId: string; details?: string; actorId?: string }) => void;

  resetToDefaults: () => void;
  exportWorkspaceJSON: () => void;
  exportActionsCSV: () => void;

  lastSyncedAt: Date | null;
  isSyncing: boolean;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USERS: 'tumcreate_v8_users',
  CURRENT_USER: 'tumcreate_v8_current_user',
  WORKING_AREAS: 'tumcreate_v8_working_areas',
  ACTIONS: 'tumcreate_v8_actions',
  KPIS: 'tumcreate_v8_kpis',
  MILESTONES: 'tumcreate_v8_milestones',
  CALENDAR_CATEGORIES: 'tumcreate_v8_calendar_categories',
  CALENDAR_EVENTS: 'tumcreate_v8_calendar_events',
  QUESTIONS: 'tumcreate_v8_questions',
  QUESTION_ANSWERS: 'tumcreate_v8_question_answers',
  NOTIFICATIONS: 'tumcreate_v8_notifications',
  AUDIT_LOGS: 'tumcreate_v8_audit_logs',
  COMPLETION_HISTORY: 'tumcreate_v8_completion_history',
};

export function normalizeUserWorkingAreas(u: User): User {
  if (!u) return u;
  const workingAreaIds = Array.isArray(u.workingAreaIds) && u.workingAreaIds.length > 0
    ? u.workingAreaIds
    : (u.primaryWorkingAreaId ? [u.primaryWorkingAreaId] : ['general']);
  const primaryWorkingAreaId = u.primaryWorkingAreaId || workingAreaIds[0] || 'general';
  return {
    ...u,
    workingAreaIds,
    primaryWorkingAreaId,
  };
}

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isLoaded, setIsLoaded] = useState(false);

  const [users, setUsers] = useState<User[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.USERS);
      if (saved) {
        try {
          const parsed: User[] = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            const seen = new Set<string>();
            return parsed.filter((u) => {
              if (!u.id || seen.has(u.id)) return false;
              seen.add(u.id);
              return true;
            }).map(normalizeUserWorkingAreas);
          }
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [currentUser, setCurrentUserState] = useState<User>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.id) return normalizeUserWorkingAreas(parsed);
        } catch (e) { console.error(e); }
      }
    }
    return null as any;
  });

  const [workingAreas, setWorkingAreas] = useState<WorkingArea[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.WORKING_AREAS);
      if (saved) {
        try {
          const parsed: WorkingArea[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [actions, setActions] = useState<ActionItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.ACTIONS);
      if (saved) {
        try {
          const parsed: ActionItem[] = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const todayStr = `${year}-${month}-${day}`;
            return parsed.map((a) => {
              if (a.dueDate && a.dueDate < todayStr && a.status !== 'completed') {
                return { ...a, status: 'expired' as ActionStatus };
              }
              return a;
            });
          }
          return [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [completionHistory, setCompletionHistory] = useState<CompletionHistoryEntry[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.COMPLETION_HISTORY);
      if (saved) {
        try {
          const parsed: CompletionHistoryEntry[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [kpis, setKpis] = useState<KPI[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.KPIS);
      if (saved) {
        try {
          const parsed: KPI[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [milestones, setMilestones] = useState<Milestone[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.MILESTONES);
      if (saved) {
        try {
          const parsed: Milestone[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [calendarCategories, setCalendarCategories] = useState<CalendarCategory[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.CALENDAR_CATEGORIES);
      if (saved) {
        try {
          const parsed: CalendarCategory[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.CALENDAR_EVENTS);
      if (saved) {
        try {
          const parsed: CalendarEvent[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [questions, setQuestions] = useState<Question[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
      if (saved) {
        try {
          const parsed: Question[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [questionAnswers, setQuestionAnswers] = useState<QuestionAnswer[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.QUESTION_ANSWERS);
      if (saved) {
        try {
          const parsed: QuestionAnswer[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (saved) {
        try {
          const parsed: AppNotification[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
      if (saved) {
        try {
          const parsed: AuditLogEntry[] = JSON.parse(saved);
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  // Multi-user smart sync state (free-tier optimized)
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const lastSyncTimeRef = useRef<number>(0);
  const isSyncingRef = useRef<boolean>(false);
  const lastUserActivityRef = useRef<number>(Date.now());

  // Helper to reconcile return dates
  const reconcileUsersReturnDate = (userList: User[]) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    let changed = false;
    const activatedNames: string[] = [];

    const reconciled = userList.map((u) => {
      // If returnDate is defined, returnDate <= todayStr, and status is not active
      if (u.returnDate && u.returnDate <= todayStr && u.availabilityStatus !== 'active') {
        changed = true;
        activatedNames.push(u.name);
        return {
          ...u,
          availabilityStatus: 'active' as AvailabilityStatus,
          returnDate: undefined,
          availabilityNote: '',
        };
      }
      return u;
    });

    return { reconciled, changed, activatedNames };
  };

  // Helper to reconcile overdue actions
  const reconcileOverdueActions = (actionList: ActionItem[]) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    let changed = false;
    const expiredTitles: string[] = [];
    const expiredIds: string[] = [];

    const reconciled = actionList.map((a) => {
      if (a.dueDate && a.dueDate < todayStr && a.status !== 'completed' && a.status !== 'expired') {
        changed = true;
        expiredTitles.push(a.title);
        expiredIds.push(a.id);
        return {
          ...a,
          status: 'expired' as ActionStatus,
          updatedAt: new Date().toISOString(),
        };
      }
      return a;
    });

    return { reconciled, changed, expiredTitles, expiredIds };
  };

  const applySyncPayload = (payload: any) => {
    if (!payload?.success || !payload?.data) return;
    const d = payload.data;
    if (Array.isArray(d.users)) {
      const seen = new Set<string>();
      const uniqueUsers = d.users.filter((u: User) => {
        if (!u.id || seen.has(u.id)) return false;
        seen.add(u.id);
        return true;
      });
      const { reconciled } = reconcileUsersReturnDate(uniqueUsers);
      const normalizedUsers = reconciled.map(normalizeUserWorkingAreas);
      setUsers(normalizedUsers);
      // Reconcile active session with live database
      setCurrentUserState((curr) => {
        if (!curr) return curr;
        const matching = normalizedUsers.find(
          (u: User) => u.id === curr.id || u.email.toLowerCase() === curr.email.toLowerCase()
        );
        if (!matching) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
          }
          return null as any;
        }
        return normalizeUserWorkingAreas({ ...curr, ...matching });
      });
    }
    if (Array.isArray(d.workingAreas)) setWorkingAreas(d.workingAreas);
    if (Array.isArray(d.actions)) {
      const { reconciled, changed, expiredIds } = reconcileOverdueActions(d.actions);
      setActions(reconciled);
      if (changed && expiredIds.length > 0) {
        expiredIds.forEach((id) => {
          apiPatch(`/api/actions/${id}`, { status: 'expired' });
        });
      }
      const existingActionIds = new Set((reconciled as ActionItem[]).map((a) => a.id));
      setCompletionHistory((prev) => prev.filter((ch) => existingActionIds.has(ch.actionId)));
    }
    if (Array.isArray(d.kpis)) setKpis(d.kpis);
    if (Array.isArray(d.milestones)) setMilestones(d.milestones);
    if (Array.isArray(d.calendarCategories)) setCalendarCategories(d.calendarCategories);
    if (Array.isArray(d.calendarEvents)) setCalendarEvents(d.calendarEvents);
    if (Array.isArray(d.questions)) setQuestions(d.questions);
    if (Array.isArray(d.questionAnswers)) setQuestionAnswers(d.questionAnswers);
    if (Array.isArray(d.notifications)) setNotifications(d.notifications);
    if (Array.isArray(d.auditLogs)) {
      setAuditLogs((prev) => {
        const logMap = new Map<string, AuditLogEntry>();
        d.auditLogs.forEach((l: AuditLogEntry) => logMap.set(l.id, l));
        prev.forEach((l: AuditLogEntry) => {
          if (!logMap.has(l.id)) {
            logMap.set(l.id, l);
          }
        });
        return Array.from(logMap.values()).sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
      });
    }
  };

  const syncWithDatabase = async (source = 'auto') => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    setIsSyncing(true);

    try {
      const res = await fetch('/api/sync');
      if (res.ok) {
        const payload = await res.json();
        applySyncPayload(payload);
        const now = Date.now();
        lastSyncTimeRef.current = now;
        setLastSyncedAt(new Date(now));
      }
    } catch (err) {
      console.debug(`Database sync (${source}) operating in offline/fallback mode:`, err);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    setIsLoaded(true);

    const checkAndReconcile = () => {
      setUsers((prev) => {
        const { reconciled, changed, activatedNames } = reconcileUsersReturnDate(prev);
        if (changed) {
          setCurrentUserState((curr) => {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const todayStr = `${year}-${month}-${day}`;

            if (curr && curr.returnDate && curr.returnDate <= todayStr && curr.availabilityStatus !== 'active') {
              return {
                ...curr,
                availabilityStatus: 'active',
                returnDate: undefined,
                availabilityNote: '',
              };
            }
            return curr;
          });

          activatedNames.forEach((name) => {
            logAudit({
              action: 'auto_returned_availability',
              targetType: 'user',
              targetId: 'system',
              details: `System automatically restored ${name}'s status to Active on return date`,
            });
          });

          return reconciled;
        }
        return prev;
      });

      setActions((prev) => {
        const { reconciled, changed, expiredIds, expiredTitles } = reconcileOverdueActions(prev);
        if (changed) {
          expiredIds.forEach((id) => {
            apiPatch(`/api/actions/${id}`, { status: 'expired' });
          });
          expiredTitles.forEach((title) => {
            logAudit({
              action: 'auto_expired_action',
              targetType: 'action',
              targetId: 'system',
              details: `Action "${title}" reached its deadline and was automatically marked as expired`,
            });
          });
          return reconciled;
        }
        return prev;
      });
    };

    // Run local date reconciliation & initial database sync on mount
    checkAndReconcile();
    syncWithDatabase('mount');

    // 1. User activity tracker to detect idle state (15-minute inactivity protection)
    const handleUserActivity = () => {
      lastUserActivityRef.current = Date.now();
    };
    window.addEventListener('mousemove', handleUserActivity, { passive: true });
    window.addEventListener('keydown', handleUserActivity, { passive: true });
    window.addEventListener('click', handleUserActivity, { passive: true });
    window.addEventListener('scroll', handleUserActivity, { passive: true });
    window.addEventListener('touchstart', handleUserActivity, { passive: true });

    // 2. Throttled Tab Focus & Visibility Sync (Cooldown: 90 seconds)
    const handleFocusOrVisible = () => {
      handleUserActivity();
      checkAndReconcile();

      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }

      const elapsed = Date.now() - lastSyncTimeRef.current;
      if (elapsed >= 90_000) {
        syncWithDatabase('focus_return');
      }
    };

    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    // 3. Gentle Active Heartbeat: 4 minutes +/- 20s random jitter (avoids 20 users synchronizing requests)
    const jitter = Math.floor((Math.random() * 40 - 20) * 1000);
    const heartbeatIntervalMs = 240_000 + jitter; // ~220s to ~260s

    const heartbeatTimer = setInterval(() => {
      checkAndReconcile();

      // Don't poll if the tab is hidden or minimized
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }

      // Don't poll if user has been inactive for >15 minutes (protects overnight/idle tabs)
      const idleElapsed = Date.now() - lastUserActivityRef.current;
      if (idleElapsed > 15 * 60 * 1000) {
        return;
      }

      // Don't poll if a focus sync occurred recently (<90s)
      const elapsedSinceSync = Date.now() - lastSyncTimeRef.current;
      if (elapsedSinceSync >= 90_000) {
        syncWithDatabase('heartbeat');
      }
    }, heartbeatIntervalMs);

    return () => {
      clearInterval(heartbeatTimer);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      window.removeEventListener('mousemove', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      window.removeEventListener('click', handleUserActivity);
      window.removeEventListener('scroll', handleUserActivity);
      window.removeEventListener('touchstart', handleUserActivity);
    };
  }, []);


  // Sync to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
      localStorage.setItem(STORAGE_KEYS.WORKING_AREAS, JSON.stringify(workingAreas));
      localStorage.setItem(STORAGE_KEYS.ACTIONS, JSON.stringify(actions));
      localStorage.setItem(STORAGE_KEYS.KPIS, JSON.stringify(kpis));
      localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(milestones));
      localStorage.setItem(STORAGE_KEYS.CALENDAR_CATEGORIES, JSON.stringify(calendarCategories));
      localStorage.setItem(STORAGE_KEYS.CALENDAR_EVENTS, JSON.stringify(calendarEvents));
      localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
      localStorage.setItem(STORAGE_KEYS.QUESTION_ANSWERS, JSON.stringify(questionAnswers));
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
      localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(auditLogs));
      localStorage.setItem(STORAGE_KEYS.COMPLETION_HISTORY, JSON.stringify(completionHistory));
    }
  }, [
    users,
    currentUser,
    workingAreas,
    actions,
    completionHistory,
    kpis,
    milestones,
    calendarCategories,
    calendarEvents,
    questions,
    questionAnswers,
    notifications,
    auditLogs,
  ]);

  const logAudit = (entry: { action: string; targetType: AuditLogEntry['targetType']; targetId: string; details?: string; actorId?: string }) => {
    const newEntry: AuditLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      actorId: entry.actorId || currentUser?.id || 'system',
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      details: entry.details,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
    apiPost('/api/audit-logs', newEntry);
  };

  const addNotification = (notif: Omit<AppNotification, 'id' | 'createdAt' | 'isRead'>) => {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const setCurrentUser = (user: User) => {
    setCurrentUserState(user);
  };

  const signOut = () => {
    setCurrentUserState(null as any);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      window.location.href = '/login';
    }
  };

  // Production Supabase API Dispatch Helpers
  const apiPost = (url: string, data: any) => {
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch((err) => console.error(`Failed POST to ${url}:`, err));
  };

  const apiPatch = (url: string, data: any) => {
    // Explicit undefined values in payload objects get omitted by JSON.stringify().
    // Convert them to null so PATCH endpoints receive the clear instructions for the database.
    const sanitizedData =
      data && typeof data === 'object' && !Array.isArray(data)
        ? Object.fromEntries(
            Object.entries(data).map(([k, v]) => [k, v === undefined ? null : v])
          )
        : data;

    fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sanitizedData),
    }).catch((err) => console.error(`Failed PATCH to ${url}:`, err));
  };

  const apiDelete = (url: string) => {
    fetch(url, { method: 'DELETE' }).catch((err) => console.error(`Failed DELETE to ${url}:`, err));
  };

  const addUser = (user: User) => {
    const normalized = normalizeUserWorkingAreas(user);
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === normalized.id || u.email.toLowerCase() === normalized.email.toLowerCase());
      if (exists) {
        return prev.map((u) => (u.id === normalized.id || u.email.toLowerCase() === normalized.email.toLowerCase() ? { ...u, ...normalized } : u));
      }
      return [...prev, normalized];
    });
    apiPost('/api/users', normalized);
    logAudit({ action: 'created_user', targetType: 'user', targetId: normalized.id, details: `Registered ${normalized.email}` });
  };

  const updateUser = (userId: string, partial: Partial<User>) => {
    let syncedPartial = { ...partial };
    if (syncedPartial.workingAreaIds && syncedPartial.workingAreaIds.length > 0) {
      if (!syncedPartial.primaryWorkingAreaId) {
        syncedPartial.primaryWorkingAreaId = syncedPartial.workingAreaIds[0];
      }
    } else if (syncedPartial.primaryWorkingAreaId && !syncedPartial.workingAreaIds) {
      syncedPartial.workingAreaIds = [syncedPartial.primaryWorkingAreaId];
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? normalizeUserWorkingAreas({ ...u, ...syncedPartial }) : u))
    );
    if (currentUser?.id === userId) {
      setCurrentUserState((prev) => normalizeUserWorkingAreas({ ...prev, ...syncedPartial }));
    }
    apiPatch(`/api/users/${userId}`, syncedPartial);
    logAudit({ action: 'updated_user', targetType: 'user', targetId: userId, details: `Updated user profile attributes` });
  };

  const updateAvailabilityStatus = (status: AvailabilityStatus, note?: string, returnDate?: string) => {
    if (!currentUser) return;
    updateMemberAvailability(currentUser.id, status, note, returnDate);
  };

  const updateMemberAvailability = (userId: string, status: AvailabilityStatus, note?: string, returnDate?: string) => {
    const isReturningToActive = status === 'active';
    const updated: Partial<User> = {
      availabilityStatus: status,
      availabilityNote: note !== undefined ? note : '',
      returnDate: isReturningToActive ? undefined : (returnDate || undefined),
    };
    updateUser(userId, updated);
    const targetUser = users.find((u) => u.id === userId);
    const targetName = targetUser ? targetUser.name : userId;
    logAudit({
      action: 'updated_availability',
      targetType: 'user',
      targetId: userId,
      details: `${currentUser ? currentUser.name : 'User'} updated ${targetName}'s status to ${status}${note ? ` ("${note}")` : ''}${returnDate && !isReturningToActive ? ` (Return: ${returnDate})` : ''}`,
    });
  };

  const markMemberResigned = (
    userId: string,
    data: { resignedDate: string; resignationReason?: string; contributionsSummary?: string }
  ) => {
    const targetUser = users.find((u) => u.id === userId);
    const updated: Partial<User> = {
      isResigned: true,
      resignedDate: data.resignedDate,
      resignationReason: data.resignationReason || '',
      contributionsSummary: data.contributionsSummary || '',
      availabilityStatus: 'away',
      availabilityNote: 'Resigned / Project Alumni',
      returnDate: undefined,
    };
    updateUser(userId, updated);
    logAudit({
      action: 'marked_member_resigned',
      targetType: 'user',
      targetId: userId,
      details: `${currentUser ? currentUser.name : 'Admin'} recorded resignation for ${targetUser ? targetUser.name : userId} effective ${data.resignedDate}${data.resignationReason ? ` (${data.resignationReason})` : ''}`,
    });
  };

  const reinstateMember = (userId: string) => {
    const targetUser = users.find((u) => u.id === userId);
    const updated: Partial<User> = {
      isResigned: false,
      availabilityStatus: 'active',
      availabilityNote: 'Reinstated to project team',
      returnDate: undefined,
    };
    updateUser(userId, updated);
    logAudit({
      action: 'reinstated_member',
      targetType: 'user',
      targetId: userId,
      details: `${currentUser ? currentUser.name : 'Admin'} reinstated ${targetUser ? targetUser.name : userId} back to active project team`,
    });
  };


  const createWorkingArea = (name: string, description?: string) => {
    const newArea: WorkingArea = {
      id: `wa_${Date.now()}`,
      name,
      description,
      isActive: true,
      displayOrder: workingAreas.length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setWorkingAreas((prev) => [...prev, newArea]);
    apiPost('/api/working-areas', newArea);
    logAudit({ action: 'created_working_area', targetType: 'working_area', targetId: newArea.id, details: `Created area ${name}` });
  };

  const updateWorkingArea = (id: string, name: string, description?: string, isActive?: boolean) => {
    setWorkingAreas((prev) =>
      prev.map((w) =>
        w.id === id
          ? {
              ...w,
              name,
              description: description !== undefined ? description : w.description,
              isActive: isActive !== undefined ? isActive : w.isActive,
              updatedAt: new Date().toISOString(),
            }
          : w
      )
    );
    // Also sync corresponding KPI if one matches by index or ID
    const waIdx = workingAreas.findIndex((w) => w.id === id);
    if (waIdx !== -1 && kpis[waIdx]) {
      updateKPI(kpis[waIdx].id, {
        name,
        description: description !== undefined ? description : undefined,
      });
    }
    apiPatch(`/api/working-areas/${id}`, { name, description, isActive });
    logAudit({ action: 'updated_working_area', targetType: 'working_area', targetId: id, details: `Updated area ${name}` });
  };

  const deleteWorkingArea = (id: string) => {
    const wa = workingAreas.find((w) => w.id === id);
    const waIdx = workingAreas.findIndex((w) => w.id === id);
    setWorkingAreas((prev) => prev.filter((w) => w.id !== id));
    apiDelete(`/api/working-areas/${id}`);
    if (waIdx !== -1 && kpis[waIdx]) {
      deleteKPI(kpis[waIdx].id);
    }
    logAudit({ action: 'deleted_working_area', targetType: 'working_area', targetId: id, details: `Deleted area ${wa?.name || id}` });
  };

  // Actions
  const createAction = (
    data: {
      title: string;
      notes?: string;
      ownerId: string;
      category?: ActionCategory;
      subCategory?: NonResearchSubCategory;
      workingAreaId?: string;
      priority: ActionPriority;
      status?: ActionStatus;
      dueDate?: string;
      checkpointId?: string;
      milestoneId?: string;
      contributionPercentage?: number;
    },
    options?: { sendEmailAlert?: boolean }
  ) => {
    const isNonResearch = data.category === 'non_research';
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    const isPastDeadline = Boolean(data.dueDate && data.dueDate < todayStr && data.status !== 'completed');
    const initialStatus: ActionStatus = isPastDeadline ? 'expired' : (data.status || 'todo');

    const newAction: ActionItem = {
      id: `act_${Date.now()}`,
      title: data.title,
      notes: data.notes,
      ownerId: data.ownerId,
      category: data.category || 'research',
      subCategory: isNonResearch ? data.subCategory : undefined,
      workingAreaId: isNonResearch ? undefined : data.workingAreaId,
      priority: data.priority,
      status: initialStatus,
      dueDate: data.dueDate,
      checkpointId: data.checkpointId,
      milestoneId: data.milestoneId,
      contributionPercentage: data.contributionPercentage,
      createdBy: currentUser?.id || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setActions((prev) => [newAction, ...prev]);
    apiPost('/api/actions', {
      ...newAction,
      sendEmailAlert: options?.sendEmailAlert,
      actorId: currentUser?.id,
    });
    logAudit({ action: 'created_action', targetType: 'action', targetId: newAction.id, details: `Created action "${data.title}"` });

    if (data.ownerId !== currentUser?.id) {
      addNotification({
        recipientId: data.ownerId,
        type: 'assignment',
        title: 'New Action Assigned',
        body: `${currentUser?.name} assigned you: "${data.title}"`,
        targetType: 'action',
        targetId: newAction.id,
      });
    }

    return newAction;
  };

  const updateAction = (
    id: string,
    partial: Partial<ActionItem>,
    options?: { sendEmailAlert?: boolean }
  ) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    let computedStatus = partial.status;

    setActions((prev) =>
      prev.map((act) => {
        if (act.id !== id) return act;

        const targetDueDate = partial.dueDate !== undefined ? partial.dueDate : act.dueDate;
        let targetStatus = partial.status !== undefined ? partial.status : act.status;

        // If action is overdue and not completed, its status automatically becomes expired
        if (targetDueDate && targetDueDate < todayStr && targetStatus !== 'completed') {
          targetStatus = 'expired';
          computedStatus = 'expired';
        }

        const updated: ActionItem = {
          ...act,
          ...partial,
          status: targetStatus,
          updatedAt: new Date().toISOString(),
        };
        if (targetStatus === 'completed' && act.status !== 'completed') {
          updated.completedAt = new Date().toISOString();
          updated.completedBy = currentUser?.id;
        } else if (targetStatus !== 'completed') {
          updated.completedAt = undefined;
        }
        return updated;
      })
    );

    apiPatch(`/api/actions/${id}`, {
      ...partial,
      ...(computedStatus !== undefined ? { status: computedStatus } : {}),
      sendEmailAlert: options?.sendEmailAlert,
      actorId: currentUser?.id,
    });
    logAudit({ action: 'updated_action', targetType: 'action', targetId: id, details: `Updated action ${id}` });
  };

  const completeAction = (id: string, comment?: string, output?: string) => {
    const target = actions.find((a) => a.id === id);
    if (!target) return;
    const now = new Date().toISOString();
    const actorId = currentUser?.id || 'system';

    setActions((prev) =>
      prev.map((act) => {
        if (act.id !== id) return act;
        return {
          ...act,
          status: 'completed',
          completedAt: now,
          completedBy: actorId,
          completionComment: comment?.trim() || undefined,
          completionOutput: output?.trim() || undefined,
          updatedAt: now,
        };
      })
    );

    const isOtherUserAction = Boolean(target.ownerId && target.ownerId !== actorId);

    apiPatch(`/api/actions/${id}`, {
      status: 'completed',
      completedBy: actorId,
      completionComment: comment?.trim() || undefined,
      completionOutput: output?.trim() || undefined,
      sendEmailAlert: isOtherUserAction,
      actorId,
    });

    const historyEntry: CompletionHistoryEntry = {
      id: `ch_${Date.now()}`,
      actionId: id,
      actorId,
      status: 'completed',
      comment: comment?.trim() || undefined,
      output: output?.trim() || undefined,
      completedAt: now,
      createdAt: now,
    };
    setCompletionHistory((prev) => [historyEntry, ...prev]);

    logAudit({
      action: 'completed_action',
      targetType: 'action',
      targetId: id,
      details: `Completed action "${target.title}"${comment ? ` - "${comment}"` : ''}`,
    });

    if (target.ownerId !== actorId) {
      addNotification({
        recipientId: target.ownerId,
        type: 'status_change',
        title: 'Action Completed',
        body: `${currentUser?.name || 'Someone'} marked "${target.title}" as completed`,
        targetType: 'action',
        targetId: id,
      });
    }
  };

  const reopenAction = (id: string) => {
    const target = actions.find((a) => a.id === id);
    if (!target) return;
    const now = new Date().toISOString();
    const actorId = currentUser?.id || 'system';

    setActions((prev) =>
      prev.map((act) => {
        if (act.id !== id) return act;
        return {
          ...act,
          status: 'in_progress',
          completedAt: undefined,
          updatedAt: now,
        };
      })
    );

    const isOtherUserAction = Boolean(target.ownerId && target.ownerId !== actorId);

    apiPatch(`/api/actions/${id}`, {
      status: 'in_progress',
      sendEmailAlert: isOtherUserAction,
      actorId,
    });

    const historyEntry: CompletionHistoryEntry = {
      id: `ch_${Date.now()}`,
      actionId: id,
      actorId,
      status: 'in_progress',
      completedAt: target.completedAt || now,
      reopenedAt: now,
      createdAt: now,
    };
    setCompletionHistory((prev) => [historyEntry, ...prev]);

    logAudit({
      action: 'reopened_action',
      targetType: 'action',
      targetId: id,
      details: `Reopened action "${target.title}"`,
    });

    if (target.ownerId !== actorId) {
      addNotification({
        recipientId: target.ownerId,
        type: 'status_change',
        title: 'Action Reopened',
        body: `${currentUser?.name || 'Someone'} reopened "${target.title}"`,
        targetType: 'action',
        targetId: id,
      });
    }
  };

  const toggleActionComplete = (id: string) => {
    const target = actions.find((a) => a.id === id);
    if (!target) return;
    if (target.status === 'completed') {
      reopenAction(id);
    } else {
      completeAction(id);
    }
  };

  const deleteAction = (id: string) => {
    const target = actions.find((a) => a.id === id);
    setActions((prev) => prev.filter((a) => a.id !== id));
    apiDelete(`/api/actions/${id}`);
    if (target) {
      logAudit({ action: 'deleted_action', targetType: 'action', targetId: id, details: `Deleted action "${target.title}"` });
    }
  };

  // Timeline & History
  const getQuarterFromDate = (dateStr?: string): string => {
    if (!dateStr) return '2026-Q3';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '2026-Q3';
      const year = d.getFullYear();
      const month = d.getMonth();
      const q = Math.floor(month / 3) + 1;
      return `${year}-Q${q}`;
    } catch {
      return '2026-Q3';
    }
  };

  const getTimelineRecords = (targetQuarter?: string): TimelineRecord[] => {
    const records: TimelineRecord[] = [];

    // 1. Completed Actions
    actions
      .filter((a) => a.status === 'completed' && a.completedAt)
      .forEach((a) => {
        const date = a.completedAt!;
        const quarter = getQuarterFromDate(date);
        records.push({
          id: `tl_act_${a.id}`,
          type: 'action',
          title: a.title,
          date,
          quarter,
          actorId: a.completedBy || a.ownerId,
          workingAreaId: a.workingAreaId,
          category: a.category || 'research',
          subCategory: a.subCategory,
          details: a.notes,
          comment: a.completionComment,
          output: a.completionOutput,
          rawRecord: a,
          linkUrl: `/?highlight=${a.id}`,
        });
      });

    // 2. Completed Milestones
    milestones
      .filter((m) => m.status === 'completed' && (m.completedAt || m.updatedAt))
      .forEach((m) => {
        const date = m.completedAt || m.updatedAt;
        const quarter = getQuarterFromDate(date);
        const kpi = kpis.find((k) => k.id === m.kpiId);
        records.push({
          id: `tl_ms_${m.id}`,
          type: 'milestone',
          title: m.name,
          date,
          quarter,
          actorId: m.ownerId,
          workingAreaId: m.workingAreaId,
          details: m.description ? `${m.description} • Target: ${kpi?.name || 'KPI'}` : `Linked KPI: ${kpi?.name || 'KPI'}`,
          rawRecord: m,
          linkUrl: `/kpis?kpi=${m.kpiId}`,
        });
      });

    // 3. Resolved Questions
    questions
      .filter((q) => q.status === 'resolved' && (q.resolvedAt || q.updatedAt))
      .forEach((q) => {
        const date = q.resolvedAt || q.updatedAt;
        const quarter = getQuarterFromDate(date);
        const acceptedAns = questionAnswers.find(
          (ans) => ans.id === q.acceptedAnswerId || (ans.questionId === q.id && ans.isAccepted)
        );
        records.push({
          id: `tl_q_${q.id}`,
          type: 'question',
          title: q.title,
          date,
          quarter,
          actorId: q.askerId,
          workingAreaId: q.workingAreaId,
          details: q.details,
          comment: acceptedAns ? `Accepted Solution: ${acceptedAns.body}` : undefined,
          rawRecord: q,
          linkUrl: `/questions?q=${q.id}`,
        });
      });

    // 4. Past Events (excluding internal events with subcategory "TUMC - Internal")
    calendarEvents
      .filter((e) => {
        if (new Date(e.startAt).getTime() > Date.now()) return false;
        const cat = calendarCategories.find((c) => c.id === e.categoryId);
        if (
          isTumcInternalCategory(cat?.name) ||
          isTumcInternalCategory(e.categoryId) ||
          isTumcInternalCategory((e as any).subCategory) ||
          isTumcInternalCategory((e as any).category) ||
          isTumcInternalCategory((e as any).categoryName)
        ) {
          return false;
        }
        return true;
      })
      .forEach((e) => {
        const date = e.startAt;
        const quarter = getQuarterFromDate(date);
        records.push({
          id: `tl_evt_${e.id}`,
          type: 'event',
          title: e.title,
          date,
          quarter,
          actorId: e.createdBy,
          participantIds: e.participantIds || [],
          details: e.description || e.location || 'Completed calendar event',
          rawRecord: e,
          linkUrl: `/calendar?event=${e.id}`,
        });
      });

    // 5. Expired / Invalid Actions
    actions
      .filter((a) => a.status === 'expired')
      .forEach((a) => {
        const date = a.dueDate || a.updatedAt || a.createdAt;
        const quarter = getQuarterFromDate(date);
        records.push({
          id: `tl_exp_${a.id}`,
          type: 'expired_action',
          title: a.title,
          date,
          quarter,
          actorId: a.ownerId,
          workingAreaId: a.workingAreaId,
          category: a.category || 'research',
          subCategory: a.subCategory,
          details: a.notes,
          comment: a.dueDate ? `Expired past deadline: ${a.dueDate}` : 'Expired past deadline',
          output: undefined,
          rawRecord: a,
          linkUrl: `/?highlight=${a.id}`,
        });
      });

    const sorted = records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (targetQuarter && targetQuarter !== 'all') {
      return sorted.filter((r) => r.quarter === targetQuarter);
    }

    return sorted;
  };

  const getTimelineQuarters = (): string[] => {
    const allRecords = getTimelineRecords();
    const quarterSet = new Set<string>();
    quarterSet.add(getQuarterFromDate(new Date().toISOString()));
    allRecords.forEach((r) => quarterSet.add(r.quarter));
    return Array.from(quarterSet).sort((a, b) => b.localeCompare(a));
  };

  // KPIs
  const createKPI = (data: {
    name: string;
    description?: string;
    targetOutcome: string;
    unit?: string;
    ownerId?: string;
    status?: KPIStatus;
  }) => {
    const newKpi: KPI = {
      id: `kpi_${Date.now()}`,
      name: data.name,
      description: data.description,
      targetOutcome: data.targetOutcome,
      unit: data.unit,
      ownerId: data.ownerId,
      status: data.status || 'not_started',
      createdBy: currentUser?.id || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setKpis((prev) => [...prev, newKpi]);
    apiPost('/api/kpis', newKpi);
    logAudit({ action: 'created_kpi', targetType: 'kpi', targetId: newKpi.id, details: `Created KPI "${data.name}"` });
    return newKpi;
  };

  const updateKPI = (id: string, partial: Partial<KPI>) => {
    setKpis((prev) =>
      prev.map((k) => (k.id === id ? { ...k, ...partial, updatedAt: new Date().toISOString() } : k))
    );
    apiPatch(`/api/kpis/${id}`, partial);
    logAudit({ action: 'updated_kpi', targetType: 'kpi', targetId: id, details: `Updated KPI ${id}` });
  };

  const deleteKPI = (id: string) => {
    setKpis((prev) => prev.filter((k) => k.id !== id));
    setMilestones((prev) => prev.filter((m) => m.kpiId !== id));
    apiDelete(`/api/kpis/${id}`);
    logAudit({ action: 'deleted_kpi', targetType: 'kpi', targetId: id, details: `Deleted KPI and linked milestones` });
  };

  // Milestones
  const createMilestone = (data: {
    kpiId: string;
    name: string;
    description?: string;
    workingAreaId?: string;
    ownerId?: string;
    schedule?: string;
    targetDate?: string;
    status?: MilestoneStatus;
  }) => {
    const newMilestone: Milestone = {
      id: `ms_${Date.now()}`,
      kpiId: data.kpiId,
      name: data.name,
      description: data.description,
      workingAreaId: data.workingAreaId,
      ownerId: data.ownerId,
      schedule: data.schedule,
      targetDate: data.targetDate,
      status: data.status || 'upcoming',
      createdBy: currentUser?.id || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setMilestones((prev) => [...prev, newMilestone]);
    apiPost('/api/milestones', newMilestone);
    logAudit({ action: 'created_milestone', targetType: 'milestone', targetId: newMilestone.id, details: `Created milestone "${data.name}"` });
    return newMilestone;
  };

  const updateMilestone = (id: string, partial: Partial<Milestone>) => {
    setMilestones((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const updated = { ...m, ...partial, updatedAt: new Date().toISOString() };
        if (partial.status === 'completed' && m.status !== 'completed') {
          updated.completedAt = new Date().toISOString();
        } else if (partial.status && partial.status !== 'completed') {
          updated.completedAt = undefined;
        }
        return updated;
      })
    );
    apiPatch(`/api/milestones/${id}`, partial);
    logAudit({ action: 'updated_milestone', targetType: 'milestone', targetId: id, details: `Updated milestone ${id}` });
  };

  const toggleMilestoneComplete = (id: string) => {
    const target = milestones.find((m) => m.id === id);
    if (!target) return;
    const isNowCompleted = target.status !== 'completed';
    const updatedCheckpoints = (target.checkpoints || []).map((cp) => ({
      ...cp,
      isCompleted: isNowCompleted,
      completedAt: isNowCompleted ? new Date().toISOString() : undefined,
    }));
    updateMilestone(id, {
      status: isNowCompleted ? 'completed' : 'in_progress',
      completedAt: isNowCompleted ? new Date().toISOString() : undefined,
      checkpoints: updatedCheckpoints.length > 0 ? updatedCheckpoints : undefined,
    });
  };

  const deleteMilestone = (id: string) => {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
    apiDelete(`/api/milestones/${id}`);
    logAudit({ action: 'deleted_milestone', targetType: 'milestone', targetId: id, details: `Deleted milestone ${id}` });
  };

  const reorderMilestone = (workingAreaId: string, sourceMilestoneId: string, targetMilestoneId: string) => {
    if (sourceMilestoneId === targetMilestoneId) return;
    setMilestones((prev) => {
      const areaMilestones = prev.filter((m) => m.workingAreaId === workingAreaId || m.kpiId === workingAreaId);
      const sourceIdx = areaMilestones.findIndex((m) => m.id === sourceMilestoneId);
      const targetIdx = areaMilestones.findIndex((m) => m.id === targetMilestoneId);
      if (sourceIdx === -1 || targetIdx === -1) return prev;

      const reorderedArea = [...areaMilestones];
      const [moved] = reorderedArea.splice(sourceIdx, 1);
      reorderedArea.splice(targetIdx, 0, moved);

      let areaPointer = 0;
      const next = prev.map((m) => {
        if (m.workingAreaId === workingAreaId || m.kpiId === workingAreaId) {
          return reorderedArea[areaPointer++];
        }
        return m;
      });

      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(next));
      }
      apiPost('/api/milestones/reorder', { milestoneIds: next.map((m) => m.id) });
      return next;
    });

    logAudit({
      action: 'reordered_kpi',
      targetType: 'milestone',
      targetId: sourceMilestoneId,
      details: `Reordered KPI ${sourceMilestoneId} in working area ${workingAreaId}`,
    });
  };

  const moveMilestone = (workingAreaId: string, milestoneId: string, direction: 'up' | 'down') => {
    setMilestones((prev) => {
      const areaMilestones = prev.filter((m) => m.workingAreaId === workingAreaId || m.kpiId === workingAreaId);
      const idx = areaMilestones.findIndex((m) => m.id === milestoneId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= areaMilestones.length) return prev;

      const targetMilestone = areaMilestones[targetIdx];
      const sourceIdxInPrev = prev.findIndex((m) => m.id === milestoneId);
      const targetIdxInPrev = prev.findIndex((m) => m.id === targetMilestone.id);
      if (sourceIdxInPrev === -1 || targetIdxInPrev === -1) return prev;

      const next = [...prev];
      const temp = next[sourceIdxInPrev];
      next[sourceIdxInPrev] = next[targetIdxInPrev];
      next[targetIdxInPrev] = temp;

      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(next));
      }
      apiPost('/api/milestones/reorder', { milestoneIds: next.map((m) => m.id) });
      return next;
    });
  };

  // Milestone Checkpoints CRUD
  const addMilestoneCheckpoint = (
    milestoneId: string,
    data: { name: string; description?: string; targetDate?: string }
  ) => {
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target) return;
    const newCp: MilestoneCheckpoint = {
      id: `cp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      targetDate: data.targetDate || undefined,
      isCompleted: false,
    };
    const updatedCheckpoints = [...(target.checkpoints || []), newCp];
    updateMilestone(milestoneId, { checkpoints: updatedCheckpoints });
    logAudit({
      action: 'created_milestone_checkpoint',
      targetType: 'milestone',
      targetId: milestoneId,
      details: `Added checkpoint "${newCp.name}" to KPI`,
    });
  };

  const updateMilestoneCheckpoint = (
    milestoneId: string,
    checkpointId: string,
    partial: Partial<MilestoneCheckpoint>
  ) => {
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target || !target.checkpoints) return;
    const updatedCheckpoints = target.checkpoints.map((cp) =>
      cp.id === checkpointId ? { ...cp, ...partial } : cp
    );
    updateMilestone(milestoneId, { checkpoints: updatedCheckpoints });
  };

  const deleteMilestoneCheckpoint = (milestoneId: string, checkpointId: string) => {
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target || !target.checkpoints) return;
    const updatedCheckpoints = target.checkpoints.filter((cp) => cp.id !== checkpointId);
    updateMilestone(milestoneId, { checkpoints: updatedCheckpoints });
    logAudit({
      action: 'deleted_milestone_checkpoint',
      targetType: 'milestone',
      targetId: milestoneId,
      details: `Deleted checkpoint ${checkpointId} from KPI`,
    });
  };

  const toggleMilestoneCheckpoint = (milestoneId: string, checkpointId: string) => {
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target || !target.checkpoints) return;
    const updatedCheckpoints = target.checkpoints.map((cp) => {
      if (cp.id !== checkpointId) return cp;
      const isNowCompleted = !cp.isCompleted;
      return {
        ...cp,
        isCompleted: isNowCompleted,
        completedAt: isNowCompleted ? new Date().toISOString() : undefined,
        completedBy: isNowCompleted ? currentUser?.id : undefined,
      };
    });

    const allDone = updatedCheckpoints.length > 0 && updatedCheckpoints.every((cp) => cp.isCompleted);
    const anyDone = updatedCheckpoints.some((cp) => cp.isCompleted);

    updateMilestone(milestoneId, {
      checkpoints: updatedCheckpoints,
      status: allDone ? 'completed' : (anyDone ? 'in_progress' : target.status),
      completedAt: allDone ? new Date().toISOString() : undefined,
    });
  };

  const reorderMilestoneCheckpoint = (milestoneId: string, sourceCpId: string, targetCpId: string) => {
    if (sourceCpId === targetCpId) return;
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target || !target.checkpoints) return;
    const cps = [...target.checkpoints];
    const sourceIdx = cps.findIndex((c) => c.id === sourceCpId);
    const targetIdx = cps.findIndex((c) => c.id === targetCpId);
    if (sourceIdx === -1 || targetIdx === -1) return;

    const [moved] = cps.splice(sourceIdx, 1);
    cps.splice(targetIdx, 0, moved);
    updateMilestone(milestoneId, { checkpoints: cps });
  };

  const moveMilestoneCheckpoint = (milestoneId: string, checkpointId: string, direction: 'up' | 'down') => {
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target || !target.checkpoints) return;
    const cps = [...target.checkpoints];
    const idx = cps.findIndex((c) => c.id === checkpointId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= cps.length) return;

    const temp = cps[idx];
    cps[idx] = cps[targetIdx];
    cps[targetIdx] = temp;
    updateMilestone(milestoneId, { checkpoints: cps });
  };

  const getIndividualKPIProgress = (milestoneId: string) => {
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target) {
      return { percentage: 0, totalCheckpoints: 0, completedCheckpoints: 0, status: 'upcoming' as MilestoneStatus };
    }
    const cps = target.checkpoints || [];
    if (cps.length === 0) {
      const isDone = target.status === 'completed';
      return {
        percentage: isDone ? 100 : (target.status === 'in_progress' ? 50 : 0),
        totalCheckpoints: 0,
        completedCheckpoints: 0,
        status: target.status,
      };
    }

    let totalCpPercentage = 0;
    let completedCount = 0;

    cps.forEach((cp) => {
      const linked = actions.filter((a) => a.checkpointId === cp.id);
      let cpProgress = 0;
      if (cp.isCompleted) {
        cpProgress = 100;
      } else if (linked.length > 0) {
        const completedPct = linked
          .filter((a) => a.status === 'completed')
          .reduce((sum, a) => sum + (Number(a.contributionPercentage) || 0), 0);
        cpProgress = Math.min(100, completedPct);
      } else {
        cpProgress = 0;
      }

      totalCpPercentage += cpProgress;
      if (cpProgress === 100) {
        completedCount++;
      }
    });

    const percentage = Math.round(totalCpPercentage / cps.length);
    let status: MilestoneStatus = target.status;
    if (percentage === 100) {
      status = 'completed';
    } else if (percentage > 0) {
      status = 'in_progress';
    }
    return { percentage, totalCheckpoints: cps.length, completedCheckpoints: completedCount, status };
  };

  const getCheckpointActionProgress = (checkpointId: string) => {
    const linkedActions = actions.filter((a) => a.checkpointId === checkpointId);
    const totalAllocated = linkedActions.reduce(
      (sum, a) => sum + (Number(a.contributionPercentage) || 0),
      0
    );
    const completedPercentage = linkedActions
      .filter((a) => a.status === 'completed')
      .reduce((sum, a) => sum + (Number(a.contributionPercentage) || 0), 0);

    const cp = milestones
      .flatMap((m) => m.checkpoints || [])
      .find((c) => c.id === checkpointId);

    let progressPercentage = 0;
    if (cp?.isCompleted) {
      progressPercentage = 100;
    } else if (linkedActions.length > 0) {
      progressPercentage = Math.min(100, completedPercentage);
    } else {
      progressPercentage = 0;
    }

    return {
      totalAllocated,
      completedPercentage,
      progressPercentage,
      linkedActions,
    };
  };

  const getKPIProgress = (kpiId: string) => {
    const linked = milestones.filter((m) => m.workingAreaId === kpiId || m.kpiId === kpiId);
    if (linked.length === 0) {
      return { percentage: 0, total: 0, completed: 0, status: 'not_started' as KPIStatus };
    }

    let totalScore = 0;
    let completedKpis = 0;
    linked.forEach((m) => {
      const kpiProg = getIndividualKPIProgress(m.id);
      totalScore += kpiProg.percentage;
      if (kpiProg.percentage === 100 || m.status === 'completed') {
        completedKpis += 1;
      }
    });

    const percentage = Math.round(totalScore / linked.length);

    let status: KPIStatus = 'on_track';
    if (percentage === 100) {
      status = 'completed';
    } else if (linked.some((m) => m.status === 'blocked')) {
      status = 'at_risk';
    } else if (percentage === 0 && completedKpis === 0) {
      status = 'not_started';
    }

    return { percentage, total: linked.length, completed: completedKpis, status };
  };

  // Calendar
  const createCalendarCategory = (name: string, colour: string) => {
    const newCat: CalendarCategory = {
      id: `cat_${Date.now()}`,
      name,
      colour,
      isActive: true,
      createdBy: currentUser?.id || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setCalendarCategories((prev) => [...prev, newCat]);
    apiPost('/api/calendar/categories', newCat);
    logAudit({ action: 'created_calendar_category', targetType: 'calendar_category', targetId: newCat.id, details: `Created category ${name}` });
    return newCat;
  };

  const updateCalendarCategory = (id: string, partial: Partial<CalendarCategory>) => {
    setCalendarCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...partial, updatedAt: new Date().toISOString() } : c))
    );
    apiPatch(`/api/calendar/categories/${id}`, partial);
    logAudit({ action: 'updated_calendar_category', targetType: 'calendar_category', targetId: id, details: `Updated category ${id}` });
  };

  const createCalendarEvent = (data: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>) => {
    const newEvent: CalendarEvent = {
      ...data,
      id: `evt_${Date.now()}`,
      createdBy: currentUser?.id || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setCalendarEvents((prev) => [...prev, newEvent]);
    apiPost('/api/calendar/events', newEvent);
    logAudit({ action: 'created_event', targetType: 'event', targetId: newEvent.id, details: `Created event "${newEvent.title}"` });

    // Notify participants
    data.participantIds.forEach((pId) => {
      if (pId !== currentUser?.id) {
        addNotification({
          recipientId: pId,
          type: 'event',
          title: 'Event Invitation',
          body: `${currentUser?.name} invited you to "${newEvent.title}"`,
          targetType: 'event',
          targetId: newEvent.id,
        });
      }
    });

    return newEvent;
  };

  const updateCalendarEvent = (id: string, partial: Partial<CalendarEvent>) => {
    setCalendarEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...partial, updatedAt: new Date().toISOString() } : e))
    );
    apiPatch(`/api/calendar/events/${id}`, partial);
    logAudit({ action: 'updated_event', targetType: 'event', targetId: id, details: `Updated event ${id}` });
  };

  const deleteCalendarEvent = (id: string) => {
    // Remove the master event and any associated single-occurrence overrides
    setCalendarEvents((prev) => prev.filter((e) => e.id !== id && e.recurringEventId !== id));
    apiDelete(`/api/calendar/events/${id}`);
    logAudit({ action: 'deleted_event', targetType: 'event', targetId: id, details: `Deleted event ${id}` });
  };

  const deleteRecurringOccurrence = (eventId: string, dateStr: string) => {
    const target = calendarEvents.find((e) => e.id === eventId);
    // If target is an override itself, delete the override record
    if (target?.recurringEventId) {
      deleteCalendarEvent(eventId);
      return;
    }

    // Otherwise append dateStr to master event exceptionDates
    setCalendarEvents((prev) =>
      prev.map((e) => {
        if (e.id !== eventId) return e;
        const currentExceptions = e.exceptionDates || [];
        if (currentExceptions.includes(dateStr)) return e;
        const updatedExceptions = [...currentExceptions, dateStr];
        apiPatch(`/api/calendar/events/${eventId}`, { exceptionDates: updatedExceptions });
        return { ...e, exceptionDates: updatedExceptions, updatedAt: new Date().toISOString() };
      })
    );
    logAudit({
      action: 'deleted_recurring_occurrence',
      targetType: 'event',
      targetId: eventId,
      details: `Removed recurring occurrence on ${dateStr}`,
    });
  };

  const deleteRecurringFromDate = (eventId: string, dateStr: string) => {
    // Truncate the recurring series so it ends the day before `dateStr`
    const target = calendarEvents.find((e) => e.id === eventId);
    if (!target) return;

    // Compute the day before dateStr as the new end date
    const occDate = new Date(dateStr);
    occDate.setDate(occDate.getDate() - 1);
    const newEndDate = occDate.toISOString().split('T')[0];

    setCalendarEvents((prev) =>
      prev.map((e) => {
        if (e.id !== eventId) return e;
        const updatedRecurrence = {
          ...(e.recurrence || { frequency: 'daily' as const, interval: 1, endType: 'until_date' as const }),
          endType: 'until_date' as const,
          endDate: newEndDate,
        };
        apiPatch(`/api/calendar/events/${eventId}`, { recurrence: updatedRecurrence });
        return { ...e, recurrence: updatedRecurrence, updatedAt: new Date().toISOString() };
      })
    );
    logAudit({
      action: 'deleted_recurring_from_date',
      targetType: 'event',
      targetId: eventId,
      details: `Deleted recurring occurrences from ${dateStr} onwards`,
    });
  };

  // Questions
  const createQuestion = (data: {
    title: string;
    details: string;
    priority: QuestionPriority;
    workingAreaId?: string;
    actionId?: string;
    milestoneId?: string;
  }) => {
    const newQuestion: Question = {
      id: `q_${Date.now()}`,
      title: data.title,
      details: data.details,
      askerId: currentUser?.id || 'system',
      workingAreaId: data.workingAreaId,
      actionId: data.actionId,
      milestoneId: data.milestoneId,
      priority: data.priority,
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setQuestions((prev) => [newQuestion, ...prev]);
    apiPost('/api/questions', newQuestion);
    logAudit({ action: 'created_question', targetType: 'question', targetId: newQuestion.id, details: `Created question "${data.title}"` });
    return newQuestion;
  };

  const updateQuestion = (id: string, partial: Partial<Question>) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...partial, updatedAt: new Date().toISOString() } : q))
    );
    apiPatch(`/api/questions/${id}`, partial);
    logAudit({ action: 'updated_question', targetType: 'question', targetId: id, details: `Updated question ${id}` });
  };

  const addQuestionAnswer = (questionId: string, body: string) => {
    const newAnswer: QuestionAnswer = {
      id: `ans_${Date.now()}`,
      questionId,
      authorId: currentUser?.id || 'system',
      body,
      isAccepted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setQuestionAnswers((prev) => [...prev, newAnswer]);
    apiPost(`/api/questions/${questionId}/answers`, newAnswer);

    // Update question status to 'in_discussion' or 'answered' if open
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id === questionId && q.status === 'open') {
          return { ...q, status: 'in_discussion', updatedAt: new Date().toISOString() };
        }
        return q;
      })
    );

    const question = questions.find((q) => q.id === questionId);
    if (question && question.askerId !== currentUser?.id) {
      addNotification({
        recipientId: question.askerId,
        type: 'answer',
        title: 'New Response on Your Question',
        body: `${currentUser?.name} answered: "${question.title}"`,
        targetType: 'question',
        targetId: questionId,
      });
    }

    logAudit({ action: 'added_answer', targetType: 'question', targetId: questionId, details: `Added answer to question` });
    return newAnswer;
  };

  const acceptQuestionAnswer = (questionId: string, answerId: string) => {
    setQuestionAnswers((prev) =>
      prev.map((a) =>
        a.questionId === questionId ? { ...a, isAccepted: a.id === answerId } : a
      )
    );
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? {
              ...q,
              acceptedAnswerId: answerId,
              status: 'answered',
              updatedAt: new Date().toISOString(),
            }
          : q
      )
    );
    apiPatch(`/api/questions/${questionId}`, { acceptedAnswerId: answerId, status: 'answered' });
    logAudit({ action: 'accepted_answer', targetType: 'question', targetId: questionId, details: `Accepted answer ${answerId}` });
  };

  const resolveQuestion = (id: string, acceptedAnswerId?: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id
          ? {
              ...q,
              status: 'resolved',
              acceptedAnswerId: acceptedAnswerId || q.acceptedAnswerId,
              resolvedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          : q
      )
    );
    apiPatch(`/api/questions/${id}`, { status: 'resolved', acceptedAnswerId });
    logAudit({ action: 'resolved_question', targetType: 'question', targetId: id, details: `Resolved question` });
  };

  const reopenQuestion = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id
          ? {
              ...q,
              status: 'in_discussion',
              resolvedAt: undefined,
              updatedAt: new Date().toISOString(),
            }
          : q
      )
    );
    apiPatch(`/api/questions/${id}`, { status: 'in_discussion' });
    logAudit({ action: 'reopened_question', targetType: 'question', targetId: id, details: `Reopened question` });
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    setQuestionAnswers((prev) => prev.filter((a) => a.questionId !== id));
    apiDelete(`/api/questions/${id}`);
    logAudit({ action: 'deleted_question', targetType: 'question', targetId: id, details: `Deleted question` });
  };

  // Notifications
  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) =>
      prev.map((n) => (n.recipientId === currentUser?.id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
    );
  };

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => n.recipientId === currentUser?.id && !n.isRead).length;
  }, [notifications, currentUser?.id]);

  // Reset & Export
  const resetToDefaults = () => {
    if (typeof window !== 'undefined') {
      localStorage.clear();
    }
    syncWithDatabase('reset');
  };

  const exportWorkspaceJSON = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      workspace: 'TUMCREATE Progress',
      users,
      workingAreas,
      actions,
      kpis,
      milestones,
      calendarCategories,
      calendarEvents,
      questions,
      questionAnswers,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tumcreate-progress-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportActionsCSV = () => {
    const headers = ['ID', 'Title', 'Owner', 'Working Area', 'Priority', 'Status', 'Due Date', 'Created At', 'Completed At'];
    const rows = actions.map((a) => {
      const owner = users.find((u) => u.id === a.ownerId)?.name || a.ownerId;
      const area = workingAreas.find((w) => w.id === a.workingAreaId)?.name || a.workingAreaId;
      return [
        a.id,
        `"${a.title.replace(/"/g, '""')}"`,
        `"${owner}"`,
        `"${area}"`,
        a.priority,
        a.status,
        a.dueDate || '',
        a.createdAt,
        a.completedAt || '',
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tumcreate-actions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <StoreContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        signOut,
        isAuthenticated: !!currentUser,
        isLoaded,
        users,
        addUser,
        updateUser,
        updateAvailabilityStatus,
        updateMemberAvailability,
        markMemberResigned,
        reinstateMember,

        workingAreas,
        createWorkingArea,
        updateWorkingArea,
        deleteWorkingArea,

        actions,
        createAction,
        updateAction,
        completeAction,
        reopenAction,
        toggleActionComplete,
        deleteAction,
        completionHistory,
        getCheckpointActionProgress,

        getTimelineRecords,
        getTimelineQuarters,

        kpis,
        createKPI,
        updateKPI,
        deleteKPI,
        getKPIProgress,

        milestones,
        createMilestone,
        updateMilestone,
        toggleMilestoneComplete,
        deleteMilestone,
        addMilestoneCheckpoint,
        updateMilestoneCheckpoint,
        deleteMilestoneCheckpoint,
        toggleMilestoneCheckpoint,
        getIndividualKPIProgress,
        reorderMilestone,
        moveMilestone,
        reorderMilestoneCheckpoint,
        moveMilestoneCheckpoint,

        calendarCategories,
        createCalendarCategory,
        updateCalendarCategory,

        calendarEvents,
        createCalendarEvent,
        updateCalendarEvent,
        deleteCalendarEvent,
        deleteRecurringOccurrence,
        deleteRecurringFromDate,

        questions,
        createQuestion,
        updateQuestion,
        resolveQuestion,
        reopenQuestion,
        deleteQuestion,

        questionAnswers,
        addQuestionAnswer,
        acceptQuestionAnswer,

        notifications,
        unreadNotificationsCount,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,

        auditLogs,
        logAudit,

        resetToDefaults,
        exportWorkspaceJSON,
        exportActionsCSV,

        lastSyncedAt,
        isSyncing,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
