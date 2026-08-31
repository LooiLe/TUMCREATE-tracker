'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { 
  User, 
  Project, 
  Milestone, 
  Update, 
  UpdateType, 
  VisibilityLevel, 
  ProjectStatus, 
  MilestoneStatus,
  ProjectKPI,
  KPIStatus,
  Folder,
  DocumentFile,
  AuditLogEntry,
  UserRole,
  AppNotification,
  CollaborationSignal,
  CollaborationSignalType
} from '@/types';
import { 
  INITIAL_USERS, 
  INITIAL_PROJECTS, 
  INITIAL_MILESTONES, 
  INITIAL_UPDATES,
  INITIAL_KPIS,
  INITIAL_FOLDERS,
  INITIAL_DOCUMENTS,
  INITIAL_AUDIT_LOGS
} from './mock-data';
import { canUserViewUpdate } from './permissions';

interface StoreContextType {
  currentUser: User;
  setCurrentUser: (user: User) => void;
  users: User[];
  projects: Project[];
  milestones: Milestone[];
  updates: Update[];
  kpis: ProjectKPI[];
  folders: Folder[];
  documents: DocumentFile[];
  auditLogs: AuditLogEntry[];
  
  // Supabase Database Connection Status
  isDbConnected: boolean;
  isSyncing: boolean;
  refreshData: () => Promise<void>;

  // Notifications
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  
  // Quick lookup maps
  projectsMap: Map<string, Project>;
  usersMap: Map<string, User>;
  foldersMap: Map<string, Folder>;
  
  // Update Actions
  addUpdate: (data: {
    text: string;
    projectId?: string | null;
    updateType: UpdateType;
    visibility: VisibilityLevel;
    restrictedUserIds?: string[];
    tags: string[];
    links?: { title?: string; url: string }[];
    documentIds?: string[];
  }) => Update;
  deleteUpdate: (id: string) => void;
  resolveBlocker: (updateId: string, resolutionNote: string, resolvedByUserId?: string) => void;
  
  // Milestone Actions
  addMilestone: (data: {
    projectId: string;
    name: string;
    targetDate: string;
    status: MilestoneStatus;
    description?: string;
  }) => Milestone;
  updateMilestoneStatus: (id: string, status: MilestoneStatus) => void;
  deleteMilestone: (id: string) => void;
  
  // Project Actions
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  createProject: (data: Omit<Project, 'id'>) => Project;
  updateProject: (id: string, data: Partial<Omit<Project, 'id'>>) => void;
  
  // KPI Actions
  addKPI: (data: {
    projectId: string;
    name: string;
    target: string;
    current: string;
    unit?: string;
    status: KPIStatus;
    notes?: string;
  }) => ProjectKPI;
  updateKPI: (id: string, data: Partial<Omit<ProjectKPI, 'id' | 'projectId'>>) => void;
  deleteKPI: (id: string) => void;
  
  // Folder Actions
  createFolder: (data: {
    name: string;
    projectId?: string | null;
    parentId?: string | null;
  }) => Folder;
  deleteFolder: (id: string) => void;
  
  // Document Actions
  uploadDocument: (data: {
    name: string;
    size: number;
    mimeType: string;
    dataUrl?: string;
    projectId?: string | null;
    folderId?: string | null;
    tags?: string[];
    description?: string;
  }) => DocumentFile;
  deleteDocument: (id: string) => void;

  // User Management Actions (Admin & Lead)
  updateUserRole: (userId: string, role: UserRole) => void;
  addUser: (data: Omit<User, 'id'>) => User;
  updateUserProfile: (userId: string, data: Partial<Omit<User, 'id'>>) => void;

  // Audit Logging
  logAudit: (data: {
    action: string;
    targetType: AuditLogEntry['targetType'];
    targetId: string;
    details?: string;
  }) => void;

  // Collaboration Signals Actions
  addCollaborationSignal: (updateId: string, type: CollaborationSignalType, note?: string) => CollaborationSignal;
  removeCollaborationSignal: (updateId: string, signalId: string) => void;

  // Project Member Management
  updateProjectMembers: (projectId: string, memberIds: string[]) => void;

  // Export Capabilities
  exportUpdatesCSV: () => void;
  exportSummaryJSON: () => void;
  
  // Auth & Session
  isAuthenticated: boolean;
  isLoaded: boolean;
  signOut: () => void;
  loginWithEmail: (email: string) => { success: boolean; user?: User; isNew?: boolean; error?: string };

  // Filtered view
  visibleUpdates: Update[];
  resetToDefaults: () => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

const STORAGE_KEY_PREFIX = 'tumcreate_progress_';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<User>(INITIAL_USERS[1]); // Default to Alice Chen (Researcher)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [milestones, setMilestones] = useState<Milestone[]>(INITIAL_MILESTONES);
  const [updates, setUpdates] = useState<Update[]>(INITIAL_UPDATES);
  const [kpis, setKpis] = useState<ProjectKPI[]>(INITIAL_KPIS);
  const [folders, setFolders] = useState<Folder[]>(INITIAL_FOLDERS);
  const [documents, setDocuments] = useState<DocumentFile[]>(INITIAL_DOCUMENTS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDbConnected, setIsDbConnected] = useState(false);

  // Sync with Supabase API
  const refreshData = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sync');
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const { 
            users: dbUsers, 
            projects: dbProjects, 
            milestones: dbMilestones, 
            kpis: dbKpis, 
            folders: dbFolders, 
            documents: dbDocuments, 
            updates: dbUpdates, 
            auditLogs: dbAuditLogs 
          } = json.data;

          if (dbUsers && dbUsers.length > 0) setUsers(dbUsers);
          if (dbProjects && dbProjects.length > 0) setProjects(dbProjects);
          if (dbMilestones && dbMilestones.length > 0) setMilestones(dbMilestones);
          if (dbKpis && dbKpis.length > 0) setKpis(dbKpis);
          if (dbFolders && dbFolders.length > 0) setFolders(dbFolders);
          if (dbDocuments && dbDocuments.length > 0) setDocuments(dbDocuments);
          if (dbUpdates && dbUpdates.length > 0) setUpdates(dbUpdates);
          if (dbAuditLogs && dbAuditLogs.length > 0) setAuditLogs(dbAuditLogs);
          setIsDbConnected(true);
        }
      }
    } catch (err) {
      console.warn('Supabase sync warning (using cached data):', err);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Initial mount: load cached local storage for instant render, then sync from Supabase database
  useEffect(() => {
    try {
      const savedUpdates = localStorage.getItem(STORAGE_KEY_PREFIX + 'updates');
      const savedProjects = localStorage.getItem(STORAGE_KEY_PREFIX + 'projects');
      const savedMilestones = localStorage.getItem(STORAGE_KEY_PREFIX + 'milestones');
      const savedKpis = localStorage.getItem(STORAGE_KEY_PREFIX + 'kpis');
      const savedFolders = localStorage.getItem(STORAGE_KEY_PREFIX + 'folders');
      const savedDocuments = localStorage.getItem(STORAGE_KEY_PREFIX + 'documents');
      const savedAuditLogs = localStorage.getItem(STORAGE_KEY_PREFIX + 'auditLogs');
      const savedUsers = localStorage.getItem(STORAGE_KEY_PREFIX + 'users');
      const savedUserId = localStorage.getItem(STORAGE_KEY_PREFIX + 'currentUserId');
      const savedReadNotifs = localStorage.getItem(STORAGE_KEY_PREFIX + 'readNotifications');

      if (savedUpdates) setUpdates(JSON.parse(savedUpdates));
      if (savedProjects) setProjects(JSON.parse(savedProjects));
      if (savedMilestones) setMilestones(JSON.parse(savedMilestones));
      if (savedKpis) setKpis(JSON.parse(savedKpis));
      if (savedFolders) setFolders(JSON.parse(savedFolders));
      if (savedDocuments) setDocuments(JSON.parse(savedDocuments));
      if (savedAuditLogs) setAuditLogs(JSON.parse(savedAuditLogs));
      if (savedUsers) setUsers(JSON.parse(savedUsers));
      if (savedReadNotifs) setReadNotificationIds(JSON.parse(savedReadNotifs));

      const activeUsersList = savedUsers ? JSON.parse(savedUsers) : INITIAL_USERS;
      if (savedUserId) {
        const found = activeUsersList.find((u: User) => u.id === savedUserId);
        if (found) setCurrentUserState(found);
      }
      const savedAuth = localStorage.getItem(STORAGE_KEY_PREFIX + 'isAuthenticated');
      if (savedAuth === 'true') {
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
    } catch (e) {
      console.warn('Could not load stored data', e);
    } finally {
      setIsLoaded(true);
      // Fetch latest live data from Supabase
      refreshData();
    }
  }, [refreshData]);

  const setCurrentUser = useCallback((user: User) => {
    setCurrentUserState(user);
    setIsAuthenticated(true);
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'currentUserId', user.id);
      localStorage.setItem(STORAGE_KEY_PREFIX + 'isAuthenticated', 'true');
    } catch {
      // ignore
    }
  }, []);

  const signOut = useCallback(() => {
    setIsAuthenticated(false);
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'isAuthenticated', 'false');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'currentUserId');
    } catch {
      // ignore
    }
  }, []);

  const loginWithEmail = useCallback((email: string) => {
    const trimmed = email.trim().toLowerCase();
    const user = users.find(u => u.email.toLowerCase() === trimmed);
    if (user) {
      setCurrentUser(user);
      return { success: true, user, isNew: false };
    }
    return { success: false, isNew: true };
  }, [users, setCurrentUser]);

  // Save to LocalStorage cache
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'updates', JSON.stringify(updates));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'projects', JSON.stringify(projects));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'milestones', JSON.stringify(milestones));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'kpis', JSON.stringify(kpis));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'folders', JSON.stringify(folders));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'documents', JSON.stringify(documents));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'auditLogs', JSON.stringify(auditLogs));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'users', JSON.stringify(users));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'currentUserId', currentUser.id);
      localStorage.setItem(STORAGE_KEY_PREFIX + 'isAuthenticated', isAuthenticated ? 'true' : 'false');
      localStorage.setItem(STORAGE_KEY_PREFIX + 'readNotifications', JSON.stringify(readNotificationIds));
    } catch (e) {
      console.warn('Could not save data to LocalStorage', e);
    }
  }, [updates, projects, milestones, kpis, folders, documents, auditLogs, users, currentUser, isAuthenticated, readNotificationIds, isLoaded]);

  // Derived lookup maps
  const projectsMap = useMemo(() => new Map(projects.map(p => [p.id, p])), [projects]);
  const usersMap = useMemo(() => new Map(users.map(u => [u.id, u])), [users]);
  const foldersMap = useMemo(() => new Map(folders.map(f => [f.id, f])), [folders]);

  // Log Audit Action Helper (Local + Supabase)
  const logAudit = useCallback((data: {
    action: string;
    targetType: AuditLogEntry['targetType'];
    targetId: string;
    details?: string;
  }) => {
    const entry: AuditLogEntry = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      actorId: currentUser.id,
      action: data.action,
      targetType: data.targetType,
      targetId: data.targetId,
      timestamp: new Date().toISOString(),
      details: data.details,
    };
    setAuditLogs(prev => [entry, ...prev]);

    // Persist to Supabase
    fetch('/api/audit-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    }).catch(e => console.warn('Supabase audit log error:', e));
  }, [currentUser.id]);

  // Compute updates visible to the current active persona
  const visibleUpdates = useMemo(() => {
    return updates
      .filter(upd => canUserViewUpdate(currentUser, upd, projectsMap))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [updates, currentUser, projectsMap]);

  // Reactive Notifications
  const notifications: AppNotification[] = useMemo(() => {
    const list: AppNotification[] = [];
    const myProjectIds = new Set(
      projects.filter(p => p.memberIds.includes(currentUser.id) || p.leadId === currentUser.id).map(p => p.id)
    );

    // 1. Blocker alerts across visible updates (only active/unresolved blockers)
    visibleUpdates.forEach(upd => {
      if (upd.updateType === 'blocked' && !upd.isResolved) {
        const proj = upd.projectId ? projectsMap.get(upd.projectId) : null;
        const author = usersMap.get(upd.authorId);
        const id = `notif-blocker-${upd.id}`;
        list.push({
          id,
          userId: currentUser.id,
          title: `🚨 Blocker: ${proj?.name || 'General Coordination'}`,
          message: `${author?.name || 'Researcher'} flagged: "${upd.text.slice(0, 90)}${upd.text.length > 90 ? '...' : ''}"`,
          type: 'blocker',
          link: upd.projectId ? `/projects/${upd.projectId}` : '/',
          read: readNotificationIds.includes(id),
          createdAt: upd.createdAt,
        });
      }
    });

    // 1b. Blocker resolved alerts for update authors
    visibleUpdates.forEach(upd => {
      if (upd.updateType === 'blocked' && upd.isResolved && upd.authorId === currentUser.id) {
        const resolver = upd.resolvedBy ? usersMap.get(upd.resolvedBy) : null;
        const id = `notif-resolved-${upd.id}-${upd.resolvedAt}`;
        list.push({
          id,
          userId: currentUser.id,
          title: `✅ Blocker Resolved`,
          message: `${resolver?.name || 'Colleague'} marked your blocker resolved: "${upd.resolutionNote || 'Issue addressed.'}"`,
          type: 'blocker',
          link: upd.projectId ? `/projects/${upd.projectId}` : '/',
          read: readNotificationIds.includes(id),
          createdAt: upd.resolvedAt || upd.updatedAt,
        });
      }
    });

    // 2. Milestones due in <= 14 days or overdue for user's projects
    const today = new Date();
    milestones.forEach(m => {
      if (myProjectIds.has(m.projectId) && m.status !== 'completed') {
        const target = new Date(m.targetDate);
        const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        const proj = projectsMap.get(m.projectId);
        const id = `notif-milestone-${m.id}`;

        if (diffDays <= 14) {
          list.push({
            id,
            userId: currentUser.id,
            title: diffDays < 0 ? `⚠️ Overdue Milestone: ${m.name}` : `🎯 Milestone Due Soon: ${m.name}`,
            message: `${proj?.name || 'Project'} • Target: ${m.targetDate} (${diffDays < 0 ? `${Math.abs(diffDays)}d overdue` : `due in ${diffDays}d`})`,
            type: 'milestone_due',
            link: `/projects/${m.projectId}`,
            read: readNotificationIds.includes(id),
            createdAt: m.targetDate,
          });
        }
      }
    });

    // 3. Project updates in my projects from colleagues
    visibleUpdates.forEach(upd => {
      if (upd.projectId && myProjectIds.has(upd.projectId) && upd.authorId !== currentUser.id && upd.updateType !== 'blocked') {
        const proj = projectsMap.get(upd.projectId);
        const author = usersMap.get(upd.authorId);
        const id = `notif-update-${upd.id}`;
        list.push({
          id,
          userId: currentUser.id,
          title: `📝 Update on ${proj?.name || 'Project'}`,
          message: `${author?.name || 'Colleague'} posted a ${upd.updateType.replace('_', ' ')} update.`,
          type: 'project_update',
          link: `/projects/${upd.projectId}`,
          read: readNotificationIds.includes(id),
          createdAt: upd.createdAt,
        });
      }
    });

    // 4. Peer Collaboration Signals on updates authored by currentUser
    updates.forEach(upd => {
      if (upd.authorId === currentUser.id && upd.signals && upd.signals.length > 0) {
        upd.signals.forEach(sig => {
          if (sig.userId !== currentUser.id) {
            const actor = usersMap.get(sig.userId);
            const id = `notif-signal-${sig.id}`;
            const signalLabel = sig.type === 'offer_help' ? '🤝 offered assistance' :
                                sig.type === 'relevant_context' ? '💡 shared relevant context' :
                                sig.type === 'milestone_linked' ? '🎯 linked a milestone' : '👏 acknowledged';
            list.push({
              id,
              userId: currentUser.id,
              title: `${actor?.name || 'A researcher'} ${signalLabel}`,
              message: sig.note ? `"${sig.note}"` : `On update: "${upd.text.slice(0, 70)}..."`,
              type: 'collaboration_signal',
              link: upd.projectId ? `/projects/${upd.projectId}` : '/',
              read: readNotificationIds.includes(id),
              createdAt: sig.createdAt,
            });
          }
        });
      }
    });

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [projects, visibleUpdates, updates, milestones, currentUser.id, projectsMap, usersMap, readNotificationIds]);

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter(n => !n.read).length;
  }, [notifications]);

  const markNotificationRead = (id: string) => {
    setReadNotificationIds(prev => prev.includes(id) ? prev : [...prev, id]);
  };

  const markAllNotificationsRead = () => {
    setReadNotificationIds(notifications.map(n => n.id));
  };

  const addUpdate = (data: {
    text: string;
    projectId?: string | null;
    updateType: UpdateType;
    visibility: VisibilityLevel;
    restrictedUserIds?: string[];
    tags: string[];
    links?: { title?: string; url: string }[];
    documentIds?: string[];
  }) => {
    const newUpdate: Update = {
      id: 'upd-' + Date.now(),
      authorId: currentUser.id,
      projectId: data.projectId || null,
      text: data.text.trim(),
      updateType: data.updateType,
      visibility: data.visibility,
      restrictedUserIds: data.visibility === 'restricted' ? (data.restrictedUserIds || []) : undefined,
      tags: data.tags,
      links: data.links || [],
      documentIds: data.documentIds || [],
      signals: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setUpdates(prev => [newUpdate, ...prev]);
    logAudit({
      action: `Published update (${data.updateType.replace('_', ' ')})`,
      targetType: 'update',
      targetId: newUpdate.id,
      details: data.text.slice(0, 100) + (data.text.length > 100 ? '...' : ''),
    });

    // Persist to Supabase
    fetch('/api/updates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUpdate),
    }).catch(e => console.warn('Supabase create update error:', e));

    return newUpdate;
  };

  const resolveBlocker = (updateId: string, resolutionNote: string, resolvedByUserId?: string) => {
    const resolverId = resolvedByUserId || currentUser.id;
    const now = new Date().toISOString();
    setUpdates(prev => prev.map(u => {
      if (u.id !== updateId) return u;
      return {
        ...u,
        isResolved: true,
        resolvedAt: now,
        resolvedBy: resolverId,
        resolutionNote: resolutionNote.trim(),
        updatedAt: now,
      };
    }));

    logAudit({
      action: `Resolved research blocker`,
      targetType: 'update',
      targetId: updateId,
      details: `Resolution note: "${resolutionNote}"`,
    });

    // Persist to Supabase
    fetch(`/api/updates/${updateId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isResolved: true,
        resolvedById: resolverId,
        resolutionNote: resolutionNote.trim(),
      }),
    }).catch(e => console.warn('Supabase resolve blocker error:', e));
  };

  const deleteUpdate = (id: string) => {
    const target = updates.find(u => u.id === id);
    setUpdates(prev => prev.filter(u => u.id !== id));
    logAudit({
      action: 'Deleted activity update',
      targetType: 'update',
      targetId: id,
      details: target ? target.text.slice(0, 60) : undefined,
    });

    // Persist to Supabase
    fetch(`/api/updates/${id}`, {
      method: 'DELETE',
    }).catch(e => console.warn('Supabase delete update error:', e));
  };

  const addMilestone = (data: {
    projectId: string;
    name: string;
    targetDate: string;
    status: MilestoneStatus;
    description?: string;
  }) => {
    const newMs: Milestone = {
      id: 'ms-' + Date.now(),
      projectId: data.projectId,
      name: data.name,
      targetDate: data.targetDate,
      status: data.status,
      description: data.description,
    };
    setMilestones(prev => [...prev, newMs]);
    const proj = projectsMap.get(data.projectId);
    logAudit({
      action: `Created milestone "${data.name}"`,
      targetType: 'milestone',
      targetId: newMs.id,
      details: `Target date: ${data.targetDate} for project: ${proj?.name || data.projectId}`,
    });

    // Persist to Supabase
    fetch('/api/milestones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMs),
    }).catch(e => console.warn('Supabase create milestone error:', e));

    return newMs;
  };

  const updateMilestoneStatus = (id: string, status: MilestoneStatus) => {
    const ms = milestones.find(m => m.id === id);
    setMilestones(prev => prev.map(m => m.id === id ? { ...m, status } : m));
    logAudit({
      action: `Updated milestone status to "${status}"`,
      targetType: 'milestone',
      targetId: id,
      details: ms ? `Milestone: ${ms.name}` : undefined,
    });

    // Persist to Supabase
    fetch(`/api/milestones/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).catch(e => console.warn('Supabase update milestone error:', e));
  };

  const deleteMilestone = (id: string) => {
    const ms = milestones.find(m => m.id === id);
    setMilestones(prev => prev.filter(m => m.id !== id));
    logAudit({
      action: `Deleted milestone`,
      targetType: 'milestone',
      targetId: id,
      details: ms ? ms.name : undefined,
    });

    // Persist to Supabase
    fetch(`/api/milestones/${id}`, {
      method: 'DELETE',
    }).catch(e => console.warn('Supabase delete milestone error:', e));
  };

  const updateProjectStatus = (projectId: string, status: ProjectStatus) => {
    const proj = projectsMap.get(projectId);
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, status } : p));
    logAudit({
      action: `Updated project status to "${status.replace('_', ' ')}"`,
      targetType: 'project',
      targetId: projectId,
      details: proj ? proj.name : undefined,
    });

    // Persist to Supabase
    fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).catch(e => console.warn('Supabase update project status error:', e));
  };

  const createProject = (data: Omit<Project, 'id'>) => {
    const newProj: Project = {
      ...data,
      id: 'proj-' + Date.now(),
    };
    setProjects(prev => [...prev, newProj]);
    logAudit({
      action: `Created new project "${data.name}"`,
      targetType: 'project',
      targetId: newProj.id,
      details: data.description.slice(0, 100),
    });

    // Persist to Supabase
    fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProj),
    }).catch(e => console.warn('Supabase create project error:', e));

    return newProj;
  };

  const updateProject = (id: string, data: Partial<Omit<Project, 'id'>>) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, ...data } : p));
    logAudit({
      action: `Modified project configuration`,
      targetType: 'project',
      targetId: id,
      details: `Fields changed: ${Object.keys(data).join(', ')}`,
    });

    // Persist to Supabase
    fetch(`/api/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(e => console.warn('Supabase update project error:', e));
  };

  // KPI Handlers
  const addKPI = (data: {
    projectId: string;
    name: string;
    target: string;
    current: string;
    unit?: string;
    status: KPIStatus;
    notes?: string;
  }) => {
    const newKpi: ProjectKPI = {
      id: 'kpi-' + Date.now(),
      projectId: data.projectId,
      name: data.name.trim(),
      target: data.target.trim(),
      current: data.current.trim(),
      unit: data.unit?.trim(),
      status: data.status,
      notes: data.notes?.trim(),
      updatedAt: new Date().toISOString(),
    };
    setKpis(prev => [...prev, newKpi]);
    logAudit({
      action: `Added KPI target "${data.name}"`,
      targetType: 'kpi',
      targetId: newKpi.id,
      details: `Target: ${data.target} ${data.unit || ''} (Status: ${data.status})`,
    });

    // Persist to Supabase
    fetch('/api/kpis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newKpi),
    }).catch(e => console.warn('Supabase create KPI error:', e));

    return newKpi;
  };

  const updateKPI = (id: string, data: Partial<Omit<ProjectKPI, 'id' | 'projectId'>>) => {
    setKpis(prev => prev.map(k => k.id === id ? { ...k, ...data, updatedAt: new Date().toISOString() } : k));
    logAudit({
      action: `Updated KPI metric`,
      targetType: 'kpi',
      targetId: id,
      details: `Status / Value adjusted`,
    });

    // Persist to Supabase
    fetch(`/api/kpis/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(e => console.warn('Supabase update KPI error:', e));
  };

  const deleteKPI = (id: string) => {
    setKpis(prev => prev.filter(k => k.id !== id));
    logAudit({
      action: `Deleted KPI target`,
      targetType: 'kpi',
      targetId: id,
    });

    // Persist to Supabase
    fetch(`/api/kpis/${id}`, {
      method: 'DELETE',
    }).catch(e => console.warn('Supabase delete KPI error:', e));
  };

  // Folder Handlers
  const createFolder = (data: {
    name: string;
    projectId?: string | null;
    parentId?: string | null;
  }) => {
    const newFolder: Folder = {
      id: 'f-' + Date.now(),
      name: data.name.trim(),
      projectId: data.projectId || null,
      parentId: data.parentId || null,
      createdBy: currentUser.id,
      createdAt: new Date().toISOString(),
    };
    setFolders(prev => [...prev, newFolder]);
    logAudit({
      action: `Created folder "${data.name}"`,
      targetType: 'document',
      targetId: newFolder.id,
    });

    // Persist to Supabase
    fetch('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newFolder),
    }).catch(e => console.warn('Supabase create folder error:', e));

    return newFolder;
  };

  const deleteFolder = (id: string) => {
    const target = folders.find(f => f.id === id);
    setFolders(prev => prev.filter(f => f.id !== id && f.parentId !== id));
    setDocuments(prev => prev.map(d => d.folderId === id ? { ...d, folderId: null } : d));
    logAudit({
      action: `Deleted folder "${target?.name || id}"`,
      targetType: 'document',
      targetId: id,
    });

    // Persist to Supabase
    fetch(`/api/folders/${id}`, {
      method: 'DELETE',
    }).catch(e => console.warn('Supabase delete folder error:', e));
  };

  // Document Handlers
  const uploadDocument = (data: {
    name: string;
    size: number;
    mimeType: string;
    dataUrl?: string;
    projectId?: string | null;
    folderId?: string | null;
    tags?: string[];
    description?: string;
  }) => {
    const newDoc: DocumentFile = {
      id: 'doc-' + Date.now(),
      name: data.name,
      size: data.size,
      mimeType: data.mimeType,
      dataUrl: data.dataUrl,
      url: data.dataUrl || `https://storage.tum-create.edu.sg/files/${Date.now()}-${encodeURIComponent(data.name)}`,
      fileType: data.mimeType,
      fileSize: `${(data.size / (1024 * 1024)).toFixed(1)} MB`,
      projectId: data.projectId || null,
      folderId: data.folderId || null,
      uploadedBy: currentUser.id,
      tags: data.tags || [],
      description: data.description?.trim(),
      uploadedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    setDocuments(prev => [newDoc, ...prev]);
    logAudit({
      action: `Uploaded document "${data.name}"`,
      targetType: 'document',
      targetId: newDoc.id,
      details: `Size: ${(data.size / 1024).toFixed(1)} KB`,
    });

    // Persist to Supabase
    fetch('/api/documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newDoc),
    }).catch(e => console.warn('Supabase upload document error:', e));

    return newDoc;
  };

  const deleteDocument = (id: string) => {
    const target = documents.find(d => d.id === id);
    setDocuments(prev => prev.filter(d => d.id !== id));
    logAudit({
      action: `Deleted document "${target?.name || id}"`,
      targetType: 'document',
      targetId: id,
    });

    // Persist to Supabase
    fetch(`/api/documents/${id}`, {
      method: 'DELETE',
    }).catch(e => console.warn('Supabase delete document error:', e));
  };

  // User & Team Management
  const updateUserRole = (userId: string, role: UserRole) => {
    const target = users.find(u => u.id === userId);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role } : u));
    if (currentUser.id === userId) {
      setCurrentUserState(prev => ({ ...prev, role }));
    }
    logAudit({
      action: `Changed user role to "${role}"`,
      targetType: 'permission',
      targetId: userId,
      details: target ? `User: ${target.name} (${target.email})` : undefined,
    });

    // Persist to Supabase
    fetch(`/api/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    }).catch(e => console.warn('Supabase update user role error:', e));
  };

  const addUser = (data: Omit<User, 'id'>) => {
    const newUser: User = {
      ...data,
      id: 'user-' + Date.now(),
    };
    setUsers(prev => [...prev, newUser]);
    logAudit({
      action: `Added new user account "${data.name}"`,
      targetType: 'user',
      targetId: newUser.id,
      details: `Email: ${data.email}, Role: ${data.role}`,
    });

    // Persist to Supabase
    fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser),
    }).catch(e => console.warn('Supabase add user error:', e));

    return newUser;
  };

  const updateUserProfile = (userId: string, data: Partial<Omit<User, 'id'>>) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...data } : u));
    if (currentUser.id === userId) {
      setCurrentUserState(prev => ({ ...prev, ...data }));
    }
    logAudit({
      action: `Updated profile details`,
      targetType: 'user',
      targetId: userId,
      details: `Fields: ${Object.keys(data).join(', ')}`,
    });

    // Persist to Supabase
    fetch(`/api/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(e => console.warn('Supabase update user profile error:', e));
  };

  // Peer Collaboration Signals Handlers
  const addCollaborationSignal = (
    updateId: string, 
    type: CollaborationSignalType, 
    note?: string
  ) => {
    const newSignal: CollaborationSignal = {
      id: 'sig-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      updateId,
      userId: currentUser.id,
      type,
      note: note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    setUpdates(prev => prev.map(u => {
      if (u.id !== updateId) return u;
      const filtered = (u.signals || []).filter(s => !(s.userId === currentUser.id && s.type === type));
      return {
        ...u,
        signals: [...filtered, newSignal],
      };
    }));

    logAudit({
      action: `Added peer collaboration signal (${type})`,
      targetType: 'update',
      targetId: updateId,
      details: note ? `Note: "${note}"` : undefined,
    });

    // Persist to Supabase
    fetch(`/api/updates/${updateId}/signals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSignal),
    }).catch(e => console.warn('Supabase add signal error:', e));

    return newSignal;
  };

  const removeCollaborationSignal = (updateId: string, signalId: string) => {
    setUpdates(prev => prev.map(u => {
      if (u.id !== updateId) return u;
      return {
        ...u,
        signals: (u.signals || []).filter(s => s.id !== signalId),
      };
    }));

    logAudit({
      action: `Removed peer collaboration signal`,
      targetType: 'update',
      targetId: updateId,
    });

    // Persist to Supabase
    fetch(`/api/updates/${updateId}/signals?signalId=${signalId}`, {
      method: 'DELETE',
    }).catch(e => console.warn('Supabase remove signal error:', e));
  };

  // In-Place Project Member Management
  const updateProjectMembers = (projectId: string, memberIds: string[]) => {
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, memberIds } : p));
    logAudit({
      action: `Updated project collaboration roster`,
      targetType: 'project',
      targetId: projectId,
      details: `Active team size: ${memberIds.length} members`,
    });

    // Persist to Supabase
    fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberIds }),
    }).catch(e => console.warn('Supabase update roster error:', e));
  };

  // Export Utilities
  const exportUpdatesCSV = () => {
    const headers = ['ID', 'Date', 'Author', 'Project', 'Type', 'Visibility', 'Text', 'Tags'];
    const rows = visibleUpdates.map(u => [
      u.id,
      u.createdAt,
      usersMap.get(u.authorId)?.name || u.authorId,
      u.projectId ? (projectsMap.get(u.projectId)?.name || u.projectId) : 'General',
      u.updateType,
      u.visibility,
      `"${u.text.replace(/"/g, '""')}"`,
      `"${u.tags.join(', ')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `TUMCREATE_Research_Updates_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    logAudit({
      action: 'Exported visible research updates to CSV',
      targetType: 'update',
      targetId: 'export-csv',
      details: `${rows.length} records exported`,
    });
  };

  const exportSummaryJSON = () => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      exporter: currentUser.name,
      institutionalScope: 'TUMCREATE Research Portal',
      projects: projects.map(p => ({
        id: p.id,
        name: p.name,
        description: p.description,
        status: p.status,
        lead: usersMap.get(p.leadId)?.name,
        milestones: milestones.filter(m => m.projectId === p.id),
        kpis: kpis.filter(k => k.projectId === p.id),
      })),
      recentActivity: visibleUpdates.slice(0, 50),
      auditHistoryCount: auditLogs.length,
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `TUMCREATE_Research_Summary_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    logAudit({
      action: 'Exported comprehensive research summary to JSON',
      targetType: 'project',
      targetId: 'export-json',
      details: `${projects.length} projects and ${visibleUpdates.length} updates exported`,
    });
  };

  const resetToDefaults = () => {
    setUpdates(INITIAL_UPDATES);
    setProjects(INITIAL_PROJECTS);
    setMilestones(INITIAL_MILESTONES);
    setKpis(INITIAL_KPIS);
    setFolders(INITIAL_FOLDERS);
    setDocuments(INITIAL_DOCUMENTS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setUsers(INITIAL_USERS);
    setCurrentUser(INITIAL_USERS[1]);
    setReadNotificationIds([]);
    try {
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'updates');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'projects');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'milestones');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'kpis');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'folders');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'documents');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'auditLogs');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'users');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'currentUserId');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'readNotifications');
    } catch {
      // ignore
    }
  };

  return (
    <StoreContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        users,
        projects,
        milestones,
        updates,
        kpis,
        folders,
        documents,
        auditLogs,
        isDbConnected,
        isSyncing,
        refreshData,
        notifications,
        unreadNotificationsCount,
        markNotificationRead,
        markAllNotificationsRead,
        projectsMap,
        usersMap,
        foldersMap,
        addUpdate,
        deleteUpdate,
        resolveBlocker,
        addMilestone,
        updateMilestoneStatus,
        deleteMilestone,
        updateProjectStatus,
        createProject,
        updateProject,
        addKPI,
        updateKPI,
        deleteKPI,
        createFolder,
        deleteFolder,
        uploadDocument,
        deleteDocument,
        updateUserRole,
        addUser,
        updateUserProfile,
        addCollaborationSignal,
        removeCollaborationSignal,
        updateProjectMembers,
        logAudit,
        exportUpdatesCSV,
        exportSummaryJSON,
        isAuthenticated,
        isLoaded,
        signOut,
        loginWithEmail,
        visibleUpdates,
        resetToDefaults,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
