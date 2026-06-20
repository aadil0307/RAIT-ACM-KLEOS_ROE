import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const DB_PATH = join(process.cwd(), 'repute.db');
const SCHEMA_PATH = join(process.cwd(), 'lib', 'schema.sql');

let db: SqlJsDatabase | null = null;
let lastLoadedTime: number = 0;

export async function getDb(): Promise<SqlJsDatabase> {
  const SQL = await initSqlJs({
    locateFile: file => join(process.cwd(), 'node_modules', 'sql.js', 'dist', file)
  });

  const fileExists = existsSync(DB_PATH);
  const diskMtime = fileExists ? require('fs').statSync(DB_PATH).mtimeMs : 0;

  // If DB exists in memory, verify if disk file was updated by another process/route
  if (db) {
    if (!fileExists || diskMtime <= lastLoadedTime) {
      return db;
    }
    console.log('[DB] Disk file change detected. Reloading database instance...');
  }

  if (fileExists) {
    const buffer = readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
    lastLoadedTime = diskMtime;
  } else {
    db = new SQL.Database();
    lastLoadedTime = Date.now();
  }

  // Run schema
  if (existsSync(SCHEMA_PATH)) {
    const schema = readFileSync(SCHEMA_PATH, 'utf-8');
    db.run(schema);
  }

  return db;
}

export function saveDb(): void {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  writeFileSync(DB_PATH, buffer);
  
  if (existsSync(DB_PATH)) {
    lastLoadedTime = require('fs').statSync(DB_PATH).mtimeMs;
  }
}

if (!(globalThis as any).dbWriteLock) {
  (globalThis as any).dbWriteLock = Promise.resolve();
}

export async function withWriteLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const previous = (globalThis as any).dbWriteLock;
  let release: (value?: any) => void;
  (globalThis as any).dbWriteLock = new Promise(resolve => { release = resolve; });
  await previous;
  try {
    // Ensure latest state loaded before write
    await getDb();
    const result = await fn();
    saveDb();
    return result;
  } finally {
    release!();
  }
}

// Auto-save on process exit
if (typeof process !== 'undefined') {
  process.on('exit', () => saveDb());
  process.on('SIGINT', () => { saveDb(); process.exit(); });
  process.on('SIGTERM', () => { saveDb(); process.exit(); });
}

// Helper to generate UUIDs
export { v4 as generateId } from 'uuid';
