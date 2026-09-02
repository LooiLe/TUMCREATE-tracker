'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from 'react';
import {
  User,
  WorkingArea,
  ActionItem,
  ActionPriority,
  ActionStatus,
  KPI,
  KPIStatus,
  Milestone,
  MilestoneStatus,
  CalendarCategory,
  CalendarEvent,
  Question,
  QuestionPriority,
  QuestionStatus,
  QuestionAnswer,
  AppNotification,
  AuditLogEntry,
  AvailabilityStatus,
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

  workingAreas: WorkingArea[];
  createWorkingArea: (name: string, description?: string) => void;
  updateWorkingArea: (id: string, name: string, description?: string, isActive?: boolean) => void;

  actions: ActionItem[];
  createAction: (data: {
    title: string;
    notes?: string;
    ownerId: string;
    workingAreaId: string;
    priority: ActionPriority;
    status?: ActionStatus;
    dueDate?: string;
  }) => ActionItem;
  updateAction: (id: string, partial: Partial<ActionItem>) => void;
  toggleActionComplete: (id: string) => void;
  deleteAction: (id: string) => void;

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
    targetDate?: string;
    status?: MilestoneStatus;
  }) => Milestone;
  updateMilestone: (id: string, partial: Partial<Milestone>) => void;
  toggleMilestoneComplete: (id: string) => void;
  deleteMilestone: (id: string) => void;
  getKPIProgress: (kpiId: string) => { percentage: number; total: number; completed: number; status: KPIStatus };

  calendarCategories: CalendarCategory[];
  createCalendarCategory: (name: string, colour: string) => CalendarCategory;
  updateCalendarCategory: (id: string, partial: Partial<CalendarCategory>) => void;

  calendarEvents: CalendarEvent[];
  createCalendarEvent: (data: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>) => CalendarEvent;
  updateCalendarEvent: (id: string, partial: Partial<CalendarEvent>) => void;
  deleteCalendarEvent: (id: string) => void;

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
  logAudit: (entry: { action: string; targetType: AuditLogEntry['targetType']; targetId: string; details?: string }) => void;

  resetToDefaults: () => void;
  exportWorkspaceJSON: () => void;
  exportActionsCSV: () => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USERS: 'tumcreate_v7_users',
  CURRENT_USER: 'tumcreate_v7_current_user',
  WORKING_AREAS: 'tumcreate_v7_working_areas',
  ACTIONS: 'tumcreate_v7_actions',
  KPIS: 'tumcreate_v7_kpis',
  MILESTONES: 'tumcreate_v7_milestones',
  CALENDAR_CATEGORIES: 'tumcreate_v7_calendar_categories',
  CALENDAR_EVENTS: 'tumcreate_v7_calendar_events',
  QUESTIONS: 'tumcreate_v7_questions',
  QUESTION_ANSWERS: 'tumcreate_v7_question_answers',
  NOTIFICATIONS: 'tumcreate_v7_notifications',
  AUDIT_LOGS: 'tumcreate_v7_audit_logs',
};

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isLoaded, setIsLoaded] = useState(false);

  const [users, setUsers] = useState<User[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.USERS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_USERS;
  });

  const [currentUser, setCurrentUserState] = useState<User>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_USERS[0];
  });

  const [workingAreas, setWorkingAreas] = useState<WorkingArea[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.WORKING_AREAS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_WORKING_AREAS;
  });

  const [actions, setActions] = useState<ActionItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.ACTIONS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_ACTIONS;
  });

  const [kpis, setKpis] = useState<KPI[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.KPIS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_KPIS;
  });

  const [milestones, setMilestones] = useState<Milestone[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.MILESTONES);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_MILESTONES;
  });

  const [calendarCategories, setCalendarCategories] = useState<CalendarCategory[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.CALENDAR_CATEGORIES);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_CALENDAR_CATEGORIES;
  });

  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.CALENDAR_EVENTS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_CALENDAR_EVENTS;
  });

  const [questions, setQuestions] = useState<Question[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_QUESTIONS;
  });

  const [questionAnswers, setQuestionAnswers] = useState<QuestionAnswer[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.QUESTION_ANSWERS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_QUESTION_ANSWERS;
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_NOTIFICATIONS;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return INITIAL_AUDIT_LOGS;
  });

  useEffect(() => {
    setIsLoaded(true);

    // Optional background sync from Supabase API when available
    fetch('/api/sync')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (payload?.success && payload?.data) {
          const d = payload.data;
          if (d.users?.length && !localStorage.getItem(STORAGE_KEYS.USERS)) setUsers(d.users);
          if (d.workingAreas?.length && !localStorage.getItem(STORAGE_KEYS.WORKING_AREAS)) setWorkingAreas(d.workingAreas);
          if (d.actions?.length && !localStorage.getItem(STORAGE_KEYS.ACTIONS)) setActions(d.actions);
          if (d.kpis?.length && !localStorage.getItem(STORAGE_KEYS.KPIS)) setKpis(d.kpis);
          if (d.milestones?.length && !localStorage.getItem(STORAGE_KEYS.MILESTONES)) setMilestones(d.milestones);
          if (d.calendarCategories?.length && !localStorage.getItem(STORAGE_KEYS.CALENDAR_CATEGORIES)) setCalendarCategories(d.calendarCategories);
          if (d.calendarEvents?.length && !localStorage.getItem(STORAGE_KEYS.CALENDAR_EVENTS)) setCalendarEvents(d.calendarEvents);
          if (d.questions?.length && !localStorage.getItem(STORAGE_KEYS.QUESTIONS)) setQuestions(d.questions);
          if (d.questionAnswers?.length && !localStorage.getItem(STORAGE_KEYS.QUESTION_ANSWERS)) setQuestionAnswers(d.questionAnswers);
        }
      })
      .catch((err) => {
        console.debug('Operating in local workspace storage mode:', err);
      });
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
    }
  }, [
    users,
    currentUser,
    workingAreas,
    actions,
    kpis,
    milestones,
    calendarCategories,
    calendarEvents,
    questions,
    questionAnswers,
    notifications,
    auditLogs,
  ]);

  const logAudit = (entry: { action: string; targetType: AuditLogEntry['targetType']; targetId: string; details?: string }) => {
    const newEntry: AuditLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      actorId: currentUser?.id || 'system',
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      details: entry.details,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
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
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  const addUser = (user: User) => {
    setUsers((prev) => [...prev, user]);
    logAudit({ action: 'created_user', targetType: 'user', targetId: user.id, details: `Registered ${user.email}` });
  };

  const updateUser = (userId: string, partial: Partial<User>) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...partial } : u))
    );
    if (currentUser?.id === userId) {
      setCurrentUserState((prev) => ({ ...prev, ...partial }));
    }
    logAudit({ action: 'updated_user', targetType: 'user', targetId: userId, details: `Updated user profile attributes` });
  };

  const updateAvailabilityStatus = (status: AvailabilityStatus, note?: string, returnDate?: string) => {
    if (!currentUser) return;
    updateMemberAvailability(currentUser.id, status, note, returnDate);
  };

  const updateMemberAvailability = (userId: string, status: AvailabilityStatus, note?: string, returnDate?: string) => {
    const updated: Partial<User> = {
      availabilityStatus: status,
      availabilityNote: note !== undefined ? note : '',
      returnDate: returnDate || undefined,
    };
    updateUser(userId, updated);
    const targetUser = users.find((u) => u.id === userId);
    const targetName = targetUser ? targetUser.name : userId;
    logAudit({
      action: 'updated_availability',
      targetType: 'user',
      targetId: userId,
      details: `${currentUser ? currentUser.name : 'User'} updated ${targetName}'s status to ${status}${note ? ` ("${note}")` : ''}`,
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
    logAudit({ action: 'updated_working_area', targetType: 'working_area', targetId: id, details: `Updated area ${name}` });
  };

  // Actions
  const createAction = (data: {
    title: string;
    notes?: string;
    ownerId: string;
    workingAreaId: string;
    priority: ActionPriority;
    status?: ActionStatus;
    dueDate?: string;
  }) => {
    const newAction: ActionItem = {
      id: `act_${Date.now()}`,
      title: data.title,
      notes: data.notes,
      ownerId: data.ownerId,
      workingAreaId: data.workingAreaId,
      priority: data.priority,
      status: data.status || 'todo',
      dueDate: data.dueDate,
      createdBy: currentUser?.id || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setActions((prev) => [newAction, ...prev]);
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

  const updateAction = (id: string, partial: Partial<ActionItem>) => {
    setActions((prev) =>
      prev.map((act) => {
        if (act.id !== id) return act;
        const updated = { ...act, ...partial, updatedAt: new Date().toISOString() };
        if (partial.status === 'completed' && act.status !== 'completed') {
          updated.completedAt = new Date().toISOString();
        } else if (partial.status && partial.status !== 'completed') {
          updated.completedAt = undefined;
        }
        return updated;
      })
    );

    logAudit({ action: 'updated_action', targetType: 'action', targetId: id, details: `Updated action ${id}` });
  };

  const toggleActionComplete = (id: string) => {
    const target = actions.find((a) => a.id === id);
    if (!target) return;
    const isNowCompleted = target.status !== 'completed';
    updateAction(id, {
      status: isNowCompleted ? 'completed' : 'in_progress',
      completedAt: isNowCompleted ? new Date().toISOString() : undefined,
    });
  };

  const deleteAction = (id: string) => {
    const target = actions.find((a) => a.id === id);
    setActions((prev) => prev.filter((a) => a.id !== id));
    if (target) {
      logAudit({ action: 'deleted_action', targetType: 'action', targetId: id, details: `Deleted action "${target.title}"` });
    }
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
    logAudit({ action: 'created_kpi', targetType: 'kpi', targetId: newKpi.id, details: `Created KPI "${data.name}"` });
    return newKpi;
  };

  const updateKPI = (id: string, partial: Partial<KPI>) => {
    setKpis((prev) =>
      prev.map((k) => (k.id === id ? { ...k, ...partial, updatedAt: new Date().toISOString() } : k))
    );
    logAudit({ action: 'updated_kpi', targetType: 'kpi', targetId: id, details: `Updated KPI ${id}` });
  };

  const deleteKPI = (id: string) => {
    setKpis((prev) => prev.filter((k) => k.id !== id));
    setMilestones((prev) => prev.filter((m) => m.kpiId !== id));
    logAudit({ action: 'deleted_kpi', targetType: 'kpi', targetId: id, details: `Deleted KPI and linked milestones` });
  };

  // Milestones
  const createMilestone = (data: {
    kpiId: string;
    name: string;
    description?: string;
    workingAreaId?: string;
    ownerId?: string;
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
      targetDate: data.targetDate,
      status: data.status || 'upcoming',
      createdBy: currentUser?.id || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setMilestones((prev) => [...prev, newMilestone]);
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
    logAudit({ action: 'updated_milestone', targetType: 'milestone', targetId: id, details: `Updated milestone ${id}` });
  };

  const toggleMilestoneComplete = (id: string) => {
    const target = milestones.find((m) => m.id === id);
    if (!target) return;
    const isNowCompleted = target.status !== 'completed';
    updateMilestone(id, {
      status: isNowCompleted ? 'completed' : 'in_progress',
      completedAt: isNowCompleted ? new Date().toISOString() : undefined,
    });
  };

  const deleteMilestone = (id: string) => {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
    logAudit({ action: 'deleted_milestone', targetType: 'milestone', targetId: id, details: `Deleted milestone ${id}` });
  };

  const getKPIProgress = (kpiId: string) => {
    const linked = milestones.filter((m) => m.kpiId === kpiId);
    if (linked.length === 0) {
      return { percentage: 0, total: 0, completed: 0, status: 'not_started' as KPIStatus };
    }
    const completed = linked.filter((m) => m.status === 'completed').length;
    const percentage = Math.round((completed / linked.length) * 100);

    let status: KPIStatus = 'on_track';
    if (percentage === 100) {
      status = 'completed';
    } else if (linked.some((m) => m.status === 'blocked')) {
      status = 'at_risk';
    } else if (completed === 0) {
      status = 'not_started';
    }

    return { percentage, total: linked.length, completed, status };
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
    logAudit({ action: 'created_calendar_category', targetType: 'calendar_category', targetId: newCat.id, details: `Created category ${name}` });
    return newCat;
  };

  const updateCalendarCategory = (id: string, partial: Partial<CalendarCategory>) => {
    setCalendarCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...partial, updatedAt: new Date().toISOString() } : c))
    );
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
    logAudit({ action: 'updated_event', targetType: 'event', targetId: id, details: `Updated event ${id}` });
  };

  const deleteCalendarEvent = (id: string) => {
    setCalendarEvents((prev) => prev.filter((e) => e.id !== id));
    logAudit({ action: 'deleted_event', targetType: 'event', targetId: id, details: `Deleted event ${id}` });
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
    logAudit({ action: 'created_question', targetType: 'question', targetId: newQuestion.id, details: `Created question "${data.title}"` });
    return newQuestion;
  };

  const updateQuestion = (id: string, partial: Partial<Question>) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...partial, updatedAt: new Date().toISOString() } : q))
    );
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
    logAudit({ action: 'reopened_question', targetType: 'question', targetId: id, details: `Reopened question` });
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    setQuestionAnswers((prev) => prev.filter((a) => a.questionId !== id));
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
    setUsers(INITIAL_USERS);
    setCurrentUserState(INITIAL_USERS[0]);
    setWorkingAreas(INITIAL_WORKING_AREAS);
    setActions(INITIAL_ACTIONS);
    setKpis(INITIAL_KPIS);
    setMilestones(INITIAL_MILESTONES);
    setCalendarCategories(INITIAL_CALENDAR_CATEGORIES);
    setCalendarEvents(INITIAL_CALENDAR_EVENTS);
    setQuestions(INITIAL_QUESTIONS);
    setQuestionAnswers(INITIAL_QUESTION_ANSWERS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setAuditLogs(INITIAL_AUDIT_LOGS);

    if (typeof window !== 'undefined') {
      localStorage.clear();
    }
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

        workingAreas,
        createWorkingArea,
        updateWorkingArea,

        actions,
        createAction,
        updateAction,
        toggleActionComplete,
        deleteAction,

        kpis,
        createKPI,
        updateKPI,
        deleteKPI,

        milestones,
        createMilestone,
        updateMilestone,
        toggleMilestoneComplete,
        deleteMilestone,
        getKPIProgress,

        calendarCategories,
        createCalendarCategory,
        updateCalendarCategory,

        calendarEvents,
        createCalendarEvent,
        updateCalendarEvent,
        deleteCalendarEvent,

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
