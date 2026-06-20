import { getDb, withWriteLock, generateId } from '../lib/db';
import { processStatementPipeline } from '../lib/extraction/pipeline';
import { join } from 'path';
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'fs';
import { createHash } from 'crypto';

const TEST_USER_ID = 'test-worker-tamper-uuid';

async function runTest() {
  console.log(`\n========================================`);
  console.log(`Testing STATEMENT_TAMPER check...`);
  console.log(`========================================`);

  const originalPath = join(process.cwd(), 'public', 'test-statements', 'hdfc_clean_gig.pdf');
  const tempDir = join(process.cwd(), 'temp-tamper');
  if (!existsSync(tempDir)) {
    mkdirSync(tempDir, { recursive: true });
  }
  const filePath = join(tempDir, 'hdfc_tampered.pdf');

  // Copy original PDF to temp location
  const pdfBuffer = readFileSync(originalPath);
  writeFileSync(filePath, pdfBuffer);

  const initialHash = createHash('sha256').update(pdfBuffer).digest('hex');
  const statementId = generateId();

  console.log(`1. Creating bank_statement record with hash: ${initialHash.slice(0, 10)}...`);
  // Create statement record with the original hash
  await withWriteLock(async () => {
    const db = await getDb();
    db.run(
      `INSERT INTO bank_statements (id, user_id, file_hash, bank_name, period_start, period_end, parse_status, parse_confidence) 
       VALUES (?, ?, ?, ?, ?, ?, 'processing', 0)`,
      [statementId, TEST_USER_ID, initialHash, '', '', '']
    );
  });

  console.log(`2. Running initial verification on clean file...`);
  await processStatementPipeline(statementId, filePath);

  // Check that no tamper flag is present
  await withWriteLock(async () => {
    const db = await getDb();
    const frauds = db.exec(`SELECT flag_type, details FROM fraud_flags WHERE user_id = ?`, [TEST_USER_ID])[0]?.values || [];
    console.log(` - Fraud flags count on clean statement: ${frauds.length}`);
    const hasTamper = frauds.some((f: any) => f[0] === 'STATEMENT_TAMPER');
    console.log(` - Has STATEMENT_TAMPER: ${hasTamper ? 'YES' : 'NO'}`);
    if (hasTamper) {
      throw new Error("Test failed: STATEMENT_TAMPER triggered on clean statement!");
    }
  });

  console.log(`3. Directly modifying one byte of the file on disk...`);
  // Modify one byte of the PDF on disk (e.g. append a newline/space or overwrite last byte)
  const modifiedBuffer = Buffer.concat([pdfBuffer, Buffer.from([0x20])]); // Append a space
  writeFileSync(filePath, modifiedBuffer);
  const newHash = createHash('sha256').update(modifiedBuffer).digest('hex');
  console.log(` - Modified file hash: ${newHash.slice(0, 10)}...`);

  console.log(`4. Triggering re-verification of the modified statement...`);
  await processStatementPipeline(statementId, filePath);

  // Verify that the fraud flag has fired
  await withWriteLock(async () => {
    const db = await getDb();
    const frauds = db.exec(`SELECT flag_type, severity, details, penalty_points FROM fraud_flags WHERE user_id = ?`, [TEST_USER_ID])[0]?.values || [];
    console.log(`\n - Fraud flags count on tampered statement: ${frauds.length}`);
    frauds.forEach((f: any) => {
      console.log(`    * [${f[1].toUpperCase()}] ${f[0]}: ${f[2]} (Penalty: -${f[3]} pts)`);
    });
    
    const tamperFlag = frauds.find((f: any) => f[0] === 'STATEMENT_TAMPER');
    if (tamperFlag) {
      console.log(`\n========================================`);
      console.log(`SUCCESS: STATEMENT_TAMPER flag successfully fired!`);
      console.log(`========================================`);
    } else {
      throw new Error("Test failed: STATEMENT_TAMPER did not trigger on modified file!");
    }
  });
}

runTest().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
