import { User, Project, Update } from '@/types';

/**
 * Checks if a viewer has authorization to view a specific update.
 * PRD Section 14: Permissions and Visibility:
 * - private_draft: author only
 * - project: project members, project lead, or author
 * - team: members of the project's team, or author
 * - restricted: explicitly listed users in restrictedUserIds, or author
 * - organisation: all authenticated users
 */
export function canUserViewUpdate(
  viewer: User | null,
  update: Update,
  projectsMap: Map<string, Project>
): boolean {
  if (!viewer) return false;

  // The author can always see their own updates (including drafts)
  if (update.authorId === viewer.id) {
    return true;
  }

  // Private draft is visible to author only
  if (update.visibility === 'private_draft') {
    return false;
  }

  // Organisation-wide updates are visible to any authenticated user
  if (update.visibility === 'organisation') {
    return true;
  }

  // Restricted visibility
  if (update.visibility === 'restricted') {
    return update.restrictedUserIds?.includes(viewer.id) ?? false;
  }

  // Project-scoped visibility
  if (update.visibility === 'project') {
    if (!update.projectId) return true; // fallback if no project attached
    const project = projectsMap.get(update.projectId);
    if (!project) return false;
    return project.memberIds.includes(viewer.id) || project.leadId === viewer.id;
  }

  // Team-scoped visibility
  if (update.visibility === 'team') {
    if (!update.projectId) return true;
    const project = projectsMap.get(update.projectId);
    if (!project || !project.teamId) return false;
    return viewer.teamIds.includes(project.teamId);
  }

  return false;
}

/**
 * Checks if a user has lead privileges for a project (to manage milestones, edit status, etc.)
 */
export function isProjectLead(user: User | null, project: Project): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return project.leadId === user.id;
}

/**
 * Friendly label for visibility level
 */
export function getVisibilityLabel(visibility: Update['visibility']): string {
  switch (visibility) {
    case 'private_draft':
      return 'Private Draft (Only You)';
    case 'project':
      return 'Project Members';
    case 'team':
      return 'Team Members';
    case 'restricted':
      return 'Restricted Group';
    case 'organisation':
      return 'TUMCREATE Organisation';
    default:
      return visibility;
  }
}
