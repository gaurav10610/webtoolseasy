import { Pool } from "pg";

/**
 * Optional singleton PostgreSQL pool for `webtoolseasy_db` (Phase 2).
 * Uses tiny connection cap (max: 4) so it safely shares the existing
 * Railway Postgres host with naukrinotify and learning-management-system.
 * Returns null cleanly when DATABASE_URL is not configured.
 */

const globalForPg = globalThis as unknown as {
  __wtePgPool?: Pool | null;
};

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPgPool(): Pool | null {
  if (!isDatabaseConfigured()) return null;

  if (globalForPg.__wtePgPool === undefined) {
    globalForPg.__wtePgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 4,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 5_000,
      ssl:
        process.env.DATABASE_SSL === "false"
          ? false
          : process.env.DATABASE_URL?.includes("localhost") ||
              process.env.DATABASE_URL?.includes("127.0.0.1")
            ? false
            : { rejectUnauthorized: false },
    });
  }

  return globalForPg.__wtePgPool;
}
