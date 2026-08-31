// TUMCREATE Progress — Production Database Foundation & Store Adapter
// Project-First Architecture (PRD v6.1 & ARCHITECTURE v2.0)

import { INITIAL_USERS, INITIAL_PROJECTS, INITIAL_MILESTONES, INITIAL_UPDATES } from './mock-data';

export const dbFallback = {
  users: [...INITIAL_USERS],
  projects: [...INITIAL_PROJECTS],
  milestones: [...INITIAL_MILESTONES],
  updates: [...INITIAL_UPDATES],
};

/**
 * Returns a database client or structured fallback layer
 */
export function getDb() {
  return {
    isPrisma: false,
    client: dbFallback,
  };
}
