import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  __kyzamtarPrisma?: PrismaClient;
  __kyzamtarWalReady?: boolean;
};

export const prisma =
  globalForPrisma.__kyzamtarPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__kyzamtarPrisma = prisma;
}

export async function ensureSqliteWal(): Promise<void> {
  if (globalForPrisma.__kyzamtarWalReady) return;
  try {
    await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
    await prisma.$queryRawUnsafe('PRAGMA busy_timeout = 5000;');
    globalForPrisma.__kyzamtarWalReady = true;
  } catch {
    // Skip pragma error if running against a non-file test double.
  }
}
