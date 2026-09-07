import { User, ActionItem, Milestone, Question } from '@/types';

/**
 * TUMCREATE Progress PRD v7.0 Permissions Matrix
 */

export function isPIOrAdmin(user: User | null): boolean {
  if (!user) return false;
  return user.role === 'pi' || !!user.isAdministrator;
}

export function canManageAction(user: User | null, action: ActionItem): boolean {
  if (!user) return false;
  if (isPIOrAdmin(user)) return true;
  return action.ownerId === user.id || action.createdBy === user.id;
}

/**
 * Working Areas, KPIs & Milestones permissions:
 * All authenticated workspace members can create, edit, manage, and add milestone checkpoints.
 */
export function canManageKPI(user: User | null): boolean {
  return !!user;
}

export function canManageMilestone(user: User | null, milestone?: Milestone): boolean {
  return !!user;
}

/**
 * Calendar permissions: all authenticated workspace members can schedule events,
 * edit events, and manage categories.
 */
export function canManageCalendarCategories(user: User | null): boolean {
  return !!user;
}

export function canManageCalendarEvents(user: User | null): boolean {
  return !!user;
}

export function canResolveQuestion(user: User | null, question: Question): boolean {
  if (!user) return false;
  return question.askerId === user.id;
}

export function canEditQuestion(user: User | null, question: Question): boolean {
  if (!user) return false;
  return question.askerId === user.id || isPIOrAdmin(user);
}

export function canDeleteQuestion(user: User | null, question: Question): boolean {
  if (!user) return false;
  return question.askerId === user.id || isPIOrAdmin(user);
}

/**
 * Anyone in the workspace can update their own status or a colleague's status
 * to help keep the team's availability accurate.
 */
export function canUpdateUserAvailability(user: User | null): boolean {
  return !!user;
}

