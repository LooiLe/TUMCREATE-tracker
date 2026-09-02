// TUMCREATE Progress — Prisma Client Singleton & Store Adapter
// Supports production Prisma Client with local fallback

import { PrismaClient } from '@prisma/client';
import { INITIAL_USERS, INITIAL_ACTIONS, INITIAL_KPIS, INITIAL_MILESTONES, INITIAL_WORKING_AREAS } from './mock-data';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export const dbFallback = {
  users: [...INITIAL_USERS],
  workingAreas: [...INITIAL_WORKING_AREAS],
  actions: [...INITIAL_ACTIONS],
  kpis: [...INITIAL_KPIS],
  milestones: [...INITIAL_MILESTONES],
};

/**
 * Returns the Prisma database client
 */
export function getDb() {
  return {
    isPrisma: true,
    client: prisma,
    fallback: dbFallback,
  };
}
