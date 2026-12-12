import { Pool, type QueryResult, type QueryResultRow } from "pg";
import { attachDatabasePool } from "@vercel/functions";

declare global {
  var __woodguardPgPool: Pool | undefined;
}

function getConnectionString(): string {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL belum dikonfigurasi. Jalankan `neon deploy` atau hubungkan Neon Integration di Vercel."
    );
  }
  return url;
}

export function getPool(): Pool {
  if (!globalThis.__woodguardPgPool) {
    const pool = new Pool({
      connectionString: getConnectionString(),
      max: 10,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    });
    try {
      attachDatabasePool(pool);
    } catch {
      // Safe no-op outside Vercel Fluid runtime
    }
    globalThis.__woodguardPgPool = pool;
  }
  return globalThis.__woodguardPgPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const pool = getPool();
  return pool.query<T>(text, params);
}
