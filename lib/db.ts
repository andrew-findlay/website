import * as duckdb from '@duckdb/duckdb-wasm';
import type { AsyncDuckDBConnection } from '@duckdb/duckdb-wasm';
import { INIT_SQL } from '../data/schema';
import { loadSeedsFromCsv } from './seedLoader';
import type { QueryResult } from '../types';

let conn: AsyncDuckDBConnection | null = null;
let initPromise: Promise<void> | null = null;
const INIT_TIMEOUT_MS = 60_000;

function normalizeValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'bigint') {
    return Number(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeValue(item));
  }
  if (typeof value === 'object') {
    if (ArrayBuffer.isView(value)) {
      return Array.from(value as unknown as ArrayLike<unknown>, (item) => normalizeValue(item));
    }
    if (value instanceof Map) {
      return Object.fromEntries(
        Array.from(value.entries(), ([key, entry]) => [String(key), normalizeValue(entry)])
      );
    }

    // Arrow vectors and struct rows expose toJSON() to unwrap nested values.
    const toJSON = (value as { toJSON?: () => unknown }).toJSON;
    if (typeof toJSON === 'function') {
      const jsonValue = toJSON.call(value);
      if (jsonValue !== value) {
        return normalizeValue(jsonValue);
      }
    }

    const normalized: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      normalized[key] = normalizeValue(entry);
    }
    return normalized;
  }
  return value;
}

async function createDbConnection(): Promise<void> {
  const bundles = duckdb.getJsDelivrBundles();
  const bundle = await duckdb.selectBundle(bundles);

  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' })
  );
  const worker = new Worker(workerUrl);
  const database = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(), worker);
  let timeout: ReturnType<typeof setTimeout> | undefined;

  async function initialize() {
    await database.instantiate(bundle.mainModule, bundle.pthreadWorker);
    const connection = await database.connect();
    for (const sql of INIT_SQL) await connection.query(sql);
    await loadSeedsFromCsv(database);
    return connection;
  }

  const failure = new Promise<never>((_, reject) => {
    worker.onerror = () => reject(new Error('DuckDB worker failed'));
    worker.onmessageerror = () => reject(new Error('Unreadable DuckDB response'));
    timeout = setTimeout(() => reject(new Error('DuckDB initialization timed out')), INIT_TIMEOUT_MS);
  });

  try {
    conn = await Promise.race([initialize(), failure]);
  } catch (error) {
    // A failed worker may no longer respond to connection-close requests.
    worker.terminate();
    throw error;
  } finally {
    clearTimeout(timeout);
    worker.onerror = null;
    worker.onmessageerror = null;
    URL.revokeObjectURL(workerUrl);
  }
}

export async function initDB(): Promise<void> {
  if (conn) {
    return;
  }
  if (!initPromise) {
    initPromise = createDbConnection().catch((error) => {
      conn = null;
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

export async function runQuery(sql: string): Promise<QueryResult> {
  await initDB();
  if (!conn) {
    throw new Error('DuckDB connection unavailable');
  }

  const start = performance.now();
  try {
    const result = await conn.query(sql);
    const elapsedMs = performance.now() - start;

    const columns = result.schema.fields.map((field) => ({
      key: field.name,
      label: field.name,
      type: String(field.type)
    }));

    const data = result.toArray().map((row) => {
      const raw = row as Record<string, unknown>;
      const normalized: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(raw)) {
        normalized[key] = normalizeValue(value);
      }
      return normalized;
    });

    return {
      columns,
      data,
      executionTime: `${(elapsedMs / 1000).toFixed(3)}s`,
      affectedRows: data.length
    };
  } catch (error) {
    return {
      columns: [],
      data: [],
      executionTime: '0.000s',
      affectedRows: 0,
      error: error instanceof Error ? error.message : 'Query execution failed'
    };
  }
}

export async function executeStatement(sql: string): Promise<void> {
  await initDB();
  if (!conn) {
    throw new Error('DuckDB connection unavailable');
  }
  await conn.query(sql);
}
