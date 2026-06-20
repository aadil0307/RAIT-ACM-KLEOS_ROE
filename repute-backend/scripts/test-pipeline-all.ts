import { getDb, withWriteLock, generateId } from '../lib/db';
import { processStatementPipeline } from '../lib/extraction/pipeline';
import { join } from 'path';

const TEST_USER_ID = 'test-worker-uuid-1234';

async function testPdf(name: string, filename: string) {
  console.log(`\n========================================`);
  console.log(`Running Pipeline on: ${name} (${filename})`);
  console.log(`========================================`);

  const filePath = join(process.cwd(), 'public', 'test-statements', filename);
  const statementId = generateId();

  // Create statement record
  await withWriteLock(async () => {
    const db = await getDb();
    db.run(
      `INSERT INTO bank_statements (id, user_id, file_hash, bank_name, period_start, period_end, parse_status, parse_confidence) 
       VALUES (?, ?, ?, ?, ?, ?, 'processing', 0)`,
      [statementId, TEST_USER_ID, `${filename}-hash`, '', '', '']
    );
  });

  // Run pipeline
  await processStatementPipeline(statementId, filePath);

  // Retrieve results
  await withWriteLock(async () => {
    const db = await getDb();
    const stmt = db.exec(`SELECT bank_name, period_start, period_end, parse_status, parse_confidence FROM bank_statements WHERE id = ?`, [statementId])[0].values[0];
    const scoreRow = db.exec(`SELECT score, factors_json FROM trust_scores WHERE user_id = ? ORDER BY rowid DESC LIMIT 1`, [TEST_USER_ID])[0]?.values[0];
    const frauds = db.exec(`SELECT flag_type, severity, details, penalty_points FROM fraud_flags WHERE user_id = ?`, [TEST_USER_ID])[0]?.values || [];
    const signals = db.exec(`SELECT tenure_months, income_stability, consistency_score, major_gaps, growth_trend, income_sources FROM signals WHERE user_id = ?`, [TEST_USER_ID])[0]?.values[0];

    console.log(`\n[RESULTS for ${filename}]:`);
    console.log(` - Bank: ${stmt[0]}`);
    console.log(` - Period: ${stmt[1]} to ${stmt[2]}`);
    console.log(` - Parse Status: ${stmt[3]}`);
    console.log(` - Parse Confidence: ${stmt[4]}%`);
    if (scoreRow) {
      console.log(` - Computed Trust Score: ${scoreRow[0]}/100`);
      console.log(` - Score Factors:`, JSON.parse(scoreRow[1] as string));
    }
    console.log(` - Fraud Flags Triggered (${frauds.length}):`);
    frauds.forEach((f: any) => {
      console.log(`    * [${f[1].toUpperCase()}] ${f[0]}: ${f[2]} (Penalty: -${f[3]} pts)`);
    });
    if (signals) {
      console.log(` - Economic Signals:`);
      console.log(`    * Tenure: ${signals[0]} months`);
      console.log(`    * Stability (CoV score): ${signals[1]}/100`);
      console.log(`    * Consistency Score: ${signals[2]}/100`);
      console.log(`    * Major Gaps: ${signals[3]} days`);
      console.log(`    * Growth Trend: ${signals[4]}`);
      console.log(`    * Income Sources (Platforms): ${signals[5]}`);
    }
  });
}

async function run() {
  await testPdf('Clean Gig Statement', 'hdfc_clean_gig.pdf');
  await testPdf('Salary Masquerade Statement', 'sbi_salary_masquerade.pdf');
  await testPdf('Circular Transfer Loop Statement', 'generic_circular.pdf');
}

run().catch(console.error);
