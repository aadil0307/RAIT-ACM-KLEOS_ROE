import { getDb, withWriteLock, generateId } from '../lib/db';
import { appendEntryInternal } from '../lib/ledger';
import { processStatementPipeline } from '../lib/extraction/pipeline';
import { statSync, existsSync } from 'fs';
import { join } from 'path';

const DB_PATH = join(process.cwd(), 'repute.db');
const TEST_USER_ID = 'test-worker-uuid-1234';
const TEST_PHONE = '9876543210';

async function main() {
  console.log('=== Starting Verification Tests ===\n');

  // Ensure test user exists in DB
  await withWriteLock(async () => {
    const db = await getDb();
    
    // Check if user exists
    const userQuery = db.exec(`SELECT id FROM users WHERE id = ?`, [TEST_USER_ID]);
    if (userQuery.length === 0 || userQuery[0].values.length === 0) {
      db.run(
        `INSERT INTO users (id, phone, name, platforms, photo_url) VALUES (?, ?, ?, ?, ?)`,
        [TEST_USER_ID, TEST_PHONE, 'Test Worker Concurrency', JSON.stringify([]), '']
      );
      console.log('[SETUP] Created test user.');
    } else {
      console.log('[SETUP] Test user already exists.');
    }
  });

  // Test 1: mtime-resolution test
  console.log('\n--- 1. Running mtime-resolution test ---');
  if (!existsSync(DB_PATH)) {
    console.error(`Database file does not exist at ${DB_PATH}. Run db initial setup first.`);
    process.exit(1);
  }

  const mtime0 = statSync(DB_PATH).mtimeMs;
  console.log(`Initial mtimeMs: ${mtime0}`);

  // Write 1
  await withWriteLock(async () => {
    const db = await getDb();
    db.run("UPDATE users SET name = 'Mtime User 1' WHERE id = ?", [TEST_USER_ID]);
  });
  const mtime1 = statSync(DB_PATH).mtimeMs;
  console.log(`mtimeMs after Write 1: ${mtime1} (Diff: ${mtime1 - mtime0}ms)`);

  // Sleep 50ms
  console.log('Sleeping for 50ms...');
  await new Promise(resolve => setTimeout(resolve, 50));

  // Write 2
  await withWriteLock(async () => {
    const db = await getDb();
    db.run("UPDATE users SET name = 'Mtime User 2' WHERE id = ?", [TEST_USER_ID]);
  });
  const mtime2 = statSync(DB_PATH).mtimeMs;
  console.log(`mtimeMs after Write 2: ${mtime2} (Diff: ${mtime2 - mtime1}ms)`);

  if (mtime1 === mtime2) {
    console.log('WARNING: mtimeMs values are EQUAL! Mtime resolution is too coarse on this machine/filesystem.');
  } else {
    console.log('SUCCESS: mtimeMs values are DISTINCT. System supports sub-50ms mtime resolution.');
  }


  // Test 2: concurrent-write stress test
  console.log('\n--- 2. Running concurrent-write stress test ---');
  
  const testPdfPath = join(process.cwd(), 'public', 'test-statements', 'hdfc_clean_gig.pdf');
  if (!existsSync(testPdfPath)) {
    console.error(`Test statement PDF does not exist at ${testPdfPath}. Generate it first.`);
    process.exit(1);
  }

  // Create a new unique statement ID for the test
  const statementId = generateId();
  
  // Insert initial bank_statements record under lock
  await withWriteLock(async () => {
    const db = await getDb();
    db.run(
      `INSERT INTO bank_statements (id, user_id, file_hash, bank_name, period_start, period_end, parse_status, parse_confidence) 
       VALUES (?, ?, ?, ?, ?, ?, 'processing', 0)`,
      [statementId, TEST_USER_ID, 'dummy-hash-for-concurrency-test', '', '', '']
    );
  });

  const shareId = generateId();
  const shareToken = 'CONC' + Math.random().toString(36).substring(2, 6).toUpperCase();

  console.log('Launching statement upload pipeline AND share creation concurrently via Promise.all...');

  const startTime = Date.now();
  await Promise.all([
    // Operation A: Run full pipeline
    (async () => {
      console.log('[PROMISE.ALL] Starting processStatementPipeline...');
      await processStatementPipeline(statementId, testPdfPath);
      console.log('[PROMISE.ALL] processStatementPipeline finished.');
    })(),
    
    // Operation B: Run share creation
    (async () => {
      console.log('[PROMISE.ALL] Starting share creation write lock...');
      
      await withWriteLock(async () => {
        const db = await getDb();
        
        // Match production code: retrieve the latest score inside the lock
        const scoreQuery = db.exec(
          `SELECT score, factors_json FROM trust_scores WHERE user_id = ? ORDER BY computed_at DESC LIMIT 1`,
          [TEST_USER_ID]
        );

        let score = 0;
        let factors = '[]';
        if (scoreQuery.length > 0 && scoreQuery[0].values.length > 0) {
          score = scoreQuery[0].values[0][0] as number;
          factors = (scoreQuery[0].values[0][1] as string) || '[]';
        }

        db.run(
          `INSERT INTO shares (id, user_id, institution_type, shared_fields_json, share_token, score_snapshot, factors_snapshot, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
          [shareId, TEST_USER_ID, 'bank', '{}', shareToken, score, factors]
        );
        
        appendEntryInternal(db, TEST_USER_ID, {
          event: 'profile_share',
          description: `Test concurrent profile share. Token: ${shareToken}`,
          details: { shareId, shareToken, scoreSnapshot: score }
        });
        
        console.log('[PROMISE.ALL] Share creation write executed within lock.');
      });
      console.log('[PROMISE.ALL] share creation finished.');
    })()
  ]);

  console.log(`\nPromise.all completed in ${Date.now() - startTime}ms.`);

  // Verify database state
  await withWriteLock(async () => {
    const db = await getDb();
    
    // Check statement status
    const stmtCheck = db.exec(`SELECT parse_status, parse_confidence FROM bank_statements WHERE id = ?`, [statementId]);
    console.log('\n--- Database Verification Checks ---');
    if (stmtCheck.length > 0 && stmtCheck[0].values.length > 0) {
      console.log(`Bank Statement Status in DB: ${stmtCheck[0].values[0][0]}, Confidence: ${stmtCheck[0].values[0][1]}`);
    } else {
      console.error('ERROR: Bank statement not found in DB!');
    }

    // Check share status
    const shareCheck = db.exec(`SELECT share_token, score_snapshot FROM shares WHERE id = ?`, [shareId]);
    if (shareCheck.length > 0 && shareCheck[0].values.length > 0) {
      console.log(`Share record in DB: Token: ${shareCheck[0].values[0][0]}, Score Snapshot: ${shareCheck[0].values[0][1]}`);
    } else {
      console.error('ERROR: Share record not found in DB!');
    }

    // Check last 3 ledger entries
    const ledgerCheck = db.exec(
      `SELECT payload, entry_hash FROM ledger_entries WHERE user_id = ? ORDER BY created_at DESC LIMIT 3`,
      [TEST_USER_ID]
    );
    if (ledgerCheck.length > 0 && ledgerCheck[0].values.length > 0) {
      console.log('\nLast 3 ledger entries for test user:');
      ledgerCheck[0].values.forEach((row: any) => {
        const payload = JSON.parse(row[0] as string);
        console.log(` - Event: ${payload.event} | Description: ${payload.description} | Hash: ${(row[1] as string).slice(0, 12)}...`);
      });
    }
  });

  console.log('\n=== Verification Tests Finished ===');
}

main().catch(err => {
  console.error('Tests failed with error:', err);
  process.exit(1);
});
