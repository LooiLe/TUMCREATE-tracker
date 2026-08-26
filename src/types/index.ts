export type UserRole = 'researcher' | 'project_lead' | 'team_lead' | 'admin';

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
  | 'team' 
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
  avatarUrl?: string;
  role: UserRole;
  teamIds: string[];
  title?: string;
}

export interface Team {
  id: string;
  name: string;
  description: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  teamId?: string | null; // Nullable for cross-team initiatives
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
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  action: string;
  targetType: 'update' | 'project' | 'milestone' | 'user' | 'permission';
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
  projectId?: string | null;
  folderId?: string | null;
  uploadedBy: string;
  tags?: string[];
  description?: string;
  createdAt: string;
}

export interface FilterState {
  searchQuery: string;
  selectedProjectId: string | 'all';
  selectedAuthorId: string | 'all';
  selectedUpdateType: UpdateType | 'all';
  visibilityFilter: VisibilityLevel | 'all';
  selectedTeamId: string | 'all';
}

