import { getDb, withWriteLock, generateId } from './db';
import { createHash } from 'crypto';

export interface LedgerPayload {
  event: 'statement_upload' | 'score_computation' | 'profile_share' | 'institution_action' | 'profile_init';
  description: string;
  details: any;
}

export interface LedgerEntry {
  id: string;
  userId: string;
  prevHash: string | null;
  entryHash: string;
  payload: LedgerPayload;
  createdAt: string;
}

export function computeHash(prevHash: string | null, payload: any, createdAt: string): string {
  const content = `${prevHash || ''}${JSON.stringify(payload)}${createdAt}`;
  return createHash('sha256').update(content).digest('hex');
}

export function appendEntryInternal(db: any, userId: string, payload: LedgerPayload): LedgerEntry {
  const createdAt = new Date().toISOString();

  // Get last entry to find prevHash
  const lastQuery = db.exec(
    `SELECT entry_hash FROM ledger_entries WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  let prevHash: string | null = null;
  if (lastQuery.length > 0 && lastQuery[0].values.length > 0) {
    prevHash = lastQuery[0].values[0][0] as string;
  }

  const entryHash = computeHash(prevHash, payload, createdAt);
  const id = generateId();

  db.run(
    `INSERT INTO ledger_entries (id, user_id, prev_hash, entry_hash, payload, created_at) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, userId, prevHash, entryHash, JSON.stringify(payload), createdAt]
  );

  return {
    id,
    userId,
    prevHash,
    entryHash,
    payload,
    createdAt,
  };
}

export async function appendEntry(userId: string, payload: LedgerPayload): Promise<LedgerEntry> {
  return withWriteLock(async () => {
    const db = await getDb();
    return appendEntryInternal(db, userId, payload);
  });
}

export async function getEntriesForUser(userId: string): Promise<LedgerEntry[]> {
  const db = await getDb();
  const result = db.exec(
    `SELECT id, prev_hash, entry_hash, payload, created_at FROM ledger_entries WHERE user_id = ? ORDER BY created_at ASC`,
    [userId]
  );

  if (result.length === 0 || result[0].values.length === 0) return [];

  return result[0].values.map((row) => ({
    id: row[0] as string,
    userId,
    prevHash: row[1] as string | null,
    entryHash: row[2] as string,
    payload: JSON.parse(row[3] as string) as LedgerPayload,
    createdAt: row[4] as string,
  }));
}

export async function verifyChain(userId: string): Promise<boolean> {
  const entries = await getEntriesForUser(userId);
  if (entries.length === 0) return true;

  let expectedPrevHash: string | null = null;

  for (const entry of entries) {
    // 1. Verify prevHash matches what we expected
    if (entry.prevHash !== expectedPrevHash) {
      console.error(`Ledger Verification Fail: hash mismatch. Expected prev_hash: ${expectedPrevHash}, got: ${entry.prevHash}`);
      return false;
    }

    // 2. Recompute hash and verify
    const computed = computeHash(entry.prevHash, entry.payload, entry.createdAt);
    if (entry.entryHash !== computed) {
      console.error(`Ledger Verification Fail: entry hash mismatch. Recomputed: ${computed}, stored: ${entry.entryHash}`);
      return false;
    }

    expectedPrevHash = entry.entryHash;
  }

  return true;
}
