export type UserRole = 'pi' | 'research_fellow' | 'research_engineer' | 'intern' | 'admin';

export const ROLE_LABELS: Record<UserRole, string> = {
  pi: 'PI',
  research_fellow: 'Research Fellow',
  research_engineer: 'Research Engineer',
  intern: 'Intern',
  admin: 'Administrator',
};

export type UpdateType = 
  | 'working_on' 
  | 'completed' 
  | 'blocked' 
  | 'decision' 
  | 'opportunity' 
  | 'general';

export type VisibilityLevel = 
  | 'private_draft' 
  | 'project' 
  | 'restricted' 
  | 'organisation';

export type ProjectStatus = 
  | 'not_started' 
  | 'on_track' 
  | 'at_risk' 
  | 'blocked' 
  | 'completed' 
  | 'on_hold';

export type MilestoneStatus = 
  | 'upcoming' 
  | 'in_progress' 
  | 'completed' 
  | 'delayed';

export interface User {
  id: string;
  name: string;
  email: string;
  institutionalId: string;
  password?: string;
  avatarUrl?: string;
  role: UserRole;
  title?: string;
  bio?: string;
  skills?: string[];
  location?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  leadId: string;
  memberIds: string[];
  status: ProjectStatus;
  startDate: string;
  targetEndDate?: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  name: string;
  targetDate: string; // ISO date or YYYY-MM
  status: MilestoneStatus;
  description?: string;
}

export interface UpdateLink {
  title?: string;
  url: string;
}

export type CollaborationSignalType = 'offer_help' | 'relevant_context' | 'milestone_linked' | 'kudos';

export interface CollaborationSignal {
  id: string;
  updateId: string;
  userId: string;
  type: CollaborationSignalType;
  note?: string;
  createdAt: string;
}

export interface Update {
  id: string;
  authorId: string;
  projectId?: string | null;
  text: string;
  updateType: UpdateType;
  visibility: VisibilityLevel;
  restrictedUserIds?: string[];
  tags: string[];
  links?: UpdateLink[];
  documentIds?: string[];
  signals?: CollaborationSignal[];
  isResolved?: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  action: string;
  targetType: 'update' | 'project' | 'milestone' | 'user' | 'permission' | 'document' | 'kpi';
  targetId: string;
  timestamp: string;
  details?: string;
}

export type KPIStatus = 'on_track' | 'at_risk' | 'blocked';

export interface ProjectKPI {
  id: string;
  projectId: string;
  name: string;
  target: string;
  current: string;
  unit?: string;
  status: KPIStatus;
  notes?: string;
  updatedAt: string;
}

export interface Folder {
  id: string;
  name: string;
  projectId?: string | null;
  parentId?: string | null;
  createdBy: string;
  createdAt: string;
}

export interface DocumentFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  dataUrl?: string; // base64 or blob URL
  url?: string;
  fileType?: string;
  fileSize?: string;
  projectId?: string | null;
  folderId?: string | null;
  uploadedBy: string;
  tags?: string[];
  description?: string;
  uploadedAt?: string;
  createdAt: string;
}

export interface FilterState {
  searchQuery: string;
  selectedProjectId: string | 'all';
  selectedAuthorId: string | 'all';
  selectedUpdateType: UpdateType | 'all';
  visibilityFilter: VisibilityLevel | 'all';
}

export type NotificationType = 'blocker' | 'milestone_due' | 'project_update' | 'collaboration_signal' | 'system';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  read: boolean;
  createdAt: string;
}


