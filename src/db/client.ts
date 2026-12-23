import { Pool, type PoolClient, type QueryResultRow } from "pg";

/**
 * Postgres access shaped like the Cloudflare D1 API the CMS was written
 * against: `prepare().bind().first()/all()/run()` plus `batch()`.
 *
 * Keeping that shape means the CMS queries stay as they were and the migration
 * off D1 is reviewable. Two dialect differences are handled here:
 *
 * - D1 uses `?` placeholders, Postgres uses `$1`, `$2`, … Translation skips
 *   anything inside single-quoted literals so a `?` in text is left alone.
 * - `run()` reports `meta.last_row_id`. Postgres has no such concept, so an
 *   INSERT without its own RETURNING clause gets ` RETURNING id` appended.
 *   Tables without an `id` column must therefore go through `batch()`, which
 *   never rewrites the statement.
 */

export type RunMeta = { meta: { last_row_id: number | null; changes: number } };

export type SqlStatement = {
  bind(...values: unknown[]): SqlStatement;
  first<T = QueryResultRow>(): Promise<T | null>;
  all<T = QueryResultRow>(): Promise<{ results: T[] }>;
  run(): Promise<RunMeta>;
};

export type SqlDatabase = {
  prepare(sql: string): SqlStatement;
  batch(statements: SqlStatement[]): Promise<void>;
};

/** Rewrites `?` placeholders to `$n`, ignoring single-quoted string literals. */
export function toPositionalPlaceholders(sql: string): string {
  let out = "";
  let index = 0;
  let inLiteral = false;
  for (let position = 0; position < sql.length; position += 1) {
    const character = sql[position];
    if (character === "'") {
      inLiteral = !inLiteral;
      out += character;
      continue;
    }
    if (character === "?" && !inLiteral) {
      index += 1;
      out += `$${index}`;
      continue;
    }
    out += character;
  }
  return out;
}

/** Exported for tests: INSERT statements need RETURNING to report an id. */
export function withReturningId(sql: string): { sql: string; returnsId: boolean } {
  if (!/^\s*insert\s/i.test(sql)) return { sql, returnsId: false };
  if (/\breturning\b/i.test(sql)) return { sql, returnsId: true };
  return { sql: `${sql.replace(/;\s*$/, "")} RETURNING id`, returnsId: true };
}

type Executor = {
  query(sql: string, values: unknown[]): Promise<{ rows: QueryResultRow[]; rowCount: number | null }>;
};

class Statement implements SqlStatement {
  readonly sql: string;
  values: unknown[] = [];
  // Plain field rather than a constructor parameter property, so the module
  // can be imported directly by the test runner's type stripping.
  private readonly executor: Executor;

  constructor(sql: string, executor: Executor) {
    this.sql = sql;
    this.executor = executor;
  }

  bind(...values: unknown[]): SqlStatement {
    this.values = values;
    return this;
  }

  async first<T = QueryResultRow>(): Promise<T | null> {
    const { rows } = await this.executor.query(toPositionalPlaceholders(this.sql), this.values);
    return (rows[0] as T | undefined) ?? null;
  }

  async all<T = QueryResultRow>(): Promise<{ results: T[] }> {
    const { rows } = await this.executor.query(toPositionalPlaceholders(this.sql), this.values);
    return { results: rows as T[] };
  }

  async run(): Promise<RunMeta> {
    const { sql, returnsId } = withReturningId(this.sql);
    const { rows, rowCount } = await this.executor.query(toPositionalPlaceholders(sql), this.values);
    const inserted = returnsId ? Number((rows[0] as { id?: number } | undefined)?.id ?? Number.NaN) : Number.NaN;
    return {
      meta: {
        last_row_id: Number.isFinite(inserted) ? inserted : null,
        changes: rowCount ?? 0,
      },
    };
  }
}

/** Shared pool. Cached on globalThis so `next dev` HMR does not leak sockets. */
export function getPool(): Pool {
  const cache = globalThis as typeof globalThis & { __sevenHillsPool?: Pool };
  if (cache.__sevenHillsPool) return cache.__sevenHillsPool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Point it at the PostgreSQL database that stores content, requests and media metadata.");
  }
  const created = new Pool({
    connectionString,
    connectionTimeoutMillis: 5000,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  });
  cache.__sevenHillsPool = created;
  return created;
}

export function sqlDatabase(): SqlDatabase {
  const target = getPool();
  const executor: Executor = { query: (sql, values) => target.query(sql, values) };

  return {
    prepare(sql: string) {
      return new Statement(sql, executor);
    },
    /** All statements commit together, matching D1's atomic batch. */
    async batch(statements: SqlStatement[]) {
      if (!statements.length) return;
      const client: PoolClient = await target.connect();
      try {
        await client.query("BEGIN");
        for (const statement of statements as Statement[]) {
          await client.query(toPositionalPlaceholders(statement.sql), statement.values);
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
