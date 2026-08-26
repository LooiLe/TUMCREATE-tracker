'use client';

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { 
  User, 
  Team, 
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
  DocumentFile
} from '@/types';
import { 
  INITIAL_USERS, 
  INITIAL_TEAMS, 
  INITIAL_PROJECTS, 
  INITIAL_MILESTONES, 
  INITIAL_UPDATES,
  INITIAL_KPIS,
  INITIAL_FOLDERS,
  INITIAL_DOCUMENTS
} from './mock-data';
import { canUserViewUpdate } from './permissions';

interface StoreContextType {
  currentUser: User;
  setCurrentUser: (user: User) => void;
  users: User[];
  teams: Team[];
  projects: Project[];
  milestones: Milestone[];
  updates: Update[];
  kpis: ProjectKPI[];
  folders: Folder[];
  documents: DocumentFile[];
  
  // Quick lookup maps
  projectsMap: Map<string, Project>;
  usersMap: Map<string, User>;
  teamsMap: Map<string, Team>;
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
  }) => Update;
  deleteUpdate: (id: string) => void;
  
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
  
  // Filtered view
  visibleUpdates: Update[];
  resetToDefaults: () => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

const STORAGE_KEY_PREFIX = 'tumcreate_progress_';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USERS[1]); // Default to Alice Chen (Researcher)
  const [users] = useState<User[]>(INITIAL_USERS);
  const [teams] = useState<Team[]>(INITIAL_TEAMS);
  
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [milestones, setMilestones] = useState<Milestone[]>(INITIAL_MILESTONES);
  const [updates, setUpdates] = useState<Update[]>(INITIAL_UPDATES);
  const [kpis, setKpis] = useState<ProjectKPI[]>(INITIAL_KPIS);
  const [folders, setFolders] = useState<Folder[]>(INITIAL_FOLDERS);
  const [documents, setDocuments] = useState<DocumentFile[]>(INITIAL_DOCUMENTS);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from LocalStorage on client mount
  useEffect(() => {
    try {
      const savedUpdates = localStorage.getItem(STORAGE_KEY_PREFIX + 'updates');
      const savedProjects = localStorage.getItem(STORAGE_KEY_PREFIX + 'projects');
      const savedMilestones = localStorage.getItem(STORAGE_KEY_PREFIX + 'milestones');
      const savedKpis = localStorage.getItem(STORAGE_KEY_PREFIX + 'kpis');
      const savedFolders = localStorage.getItem(STORAGE_KEY_PREFIX + 'folders');
      const savedDocuments = localStorage.getItem(STORAGE_KEY_PREFIX + 'documents');
      const savedUserId = localStorage.getItem(STORAGE_KEY_PREFIX + 'currentUserId');

      if (savedUpdates) setUpdates(JSON.parse(savedUpdates));
      if (savedProjects) setProjects(JSON.parse(savedProjects));
      if (savedMilestones) setMilestones(JSON.parse(savedMilestones));
      if (savedKpis) setKpis(JSON.parse(savedKpis));
      if (savedFolders) setFolders(JSON.parse(savedFolders));
      if (savedDocuments) setDocuments(JSON.parse(savedDocuments));
      if (savedUserId) {
        const found = INITIAL_USERS.find(u => u.id === savedUserId);
        if (found) setCurrentUser(found);
      }
    } catch (e) {
      console.warn('Could not load stored data', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'updates', JSON.stringify(updates));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'projects', JSON.stringify(projects));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'milestones', JSON.stringify(milestones));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'kpis', JSON.stringify(kpis));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'folders', JSON.stringify(folders));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'documents', JSON.stringify(documents));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'currentUserId', currentUser.id);
    } catch (e) {
      console.warn('Could not save data to LocalStorage', e);
    }
  }, [updates, projects, milestones, kpis, folders, documents, currentUser, isLoaded]);

  // Derived lookup maps
  const projectsMap = useMemo(() => new Map(projects.map(p => [p.id, p])), [projects]);
  const usersMap = useMemo(() => new Map(users.map(u => [u.id, u])), [users]);
  const teamsMap = useMemo(() => new Map(teams.map(t => [t.id, t])), [teams]);
  const foldersMap = useMemo(() => new Map(folders.map(f => [f.id, f])), [folders]);

  // Compute updates visible to the current active persona
  const visibleUpdates = useMemo(() => {
    return updates
      .filter(upd => canUserViewUpdate(currentUser, upd, projectsMap))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [updates, currentUser, projectsMap]);

  const addUpdate = (data: {
    text: string;
    projectId?: string | null;
    updateType: UpdateType;
    visibility: VisibilityLevel;
    restrictedUserIds?: string[];
    tags: string[];
    links?: { title?: string; url: string }[];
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setUpdates(prev => [newUpdate, ...prev]);
    return newUpdate;
  };

  const deleteUpdate = (id: string) => {
    setUpdates(prev => prev.filter(u => u.id !== id));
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
    return newMs;
  };

  const updateMilestoneStatus = (id: string, status: MilestoneStatus) => {
    setMilestones(prev => prev.map(ms => ms.id === id ? { ...ms, status } : ms));
  };

  const deleteMilestone = (id: string) => {
    setMilestones(prev => prev.filter(ms => ms.id !== id));
  };

  const updateProjectStatus = (projectId: string, status: ProjectStatus) => {
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, status } : p));
  };

  const createProject = (data: Omit<Project, 'id'>) => {
    const newProj: Project = {
      ...data,
      id: 'proj-' + Date.now(),
    };
    setProjects(prev => [...prev, newProj]);
    return newProj;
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
    return newKpi;
  };

  const updateKPI = (id: string, data: Partial<Omit<ProjectKPI, 'id' | 'projectId'>>) => {
    setKpis(prev => prev.map(k => k.id === id ? { ...k, ...data, updatedAt: new Date().toISOString() } : k));
  };

  const deleteKPI = (id: string) => {
    setKpis(prev => prev.filter(k => k.id !== id));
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
    return newFolder;
  };

  const deleteFolder = (id: string) => {
    // Delete folder and nested subfolders
    setFolders(prev => prev.filter(f => f.id !== id && f.parentId !== id));
    // Move contained documents to root
    setDocuments(prev => prev.map(d => d.folderId === id ? { ...d, folderId: null } : d));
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
      projectId: data.projectId || null,
      folderId: data.folderId || null,
      uploadedBy: currentUser.id,
      tags: data.tags || [],
      description: data.description?.trim(),
      createdAt: new Date().toISOString(),
    };
    setDocuments(prev => [newDoc, ...prev]);
    return newDoc;
  };

  const deleteDocument = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
  };

  const resetToDefaults = () => {
    setUpdates(INITIAL_UPDATES);
    setProjects(INITIAL_PROJECTS);
    setMilestones(INITIAL_MILESTONES);
    setKpis(INITIAL_KPIS);
    setFolders(INITIAL_FOLDERS);
    setDocuments(INITIAL_DOCUMENTS);
    setCurrentUser(INITIAL_USERS[1]);
    try {
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'updates');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'projects');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'milestones');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'kpis');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'folders');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'documents');
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'currentUserId');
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
        teams,
        projects,
        milestones,
        updates,
        kpis,
        folders,
        documents,
        projectsMap,
        usersMap,
        teamsMap,
        foldersMap,
        addUpdate,
        deleteUpdate,
        addMilestone,
        updateMilestoneStatus,
        deleteMilestone,
        updateProjectStatus,
        createProject,
        addKPI,
        updateKPI,
        deleteKPI,
        createFolder,
        deleteFolder,
        uploadDocument,
        deleteDocument,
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
