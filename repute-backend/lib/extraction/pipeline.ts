import { getDb, withWriteLock, generateId } from '../db';
import { parsePdf } from './pdf-parser';
import { normalizeStatementText, NormalizedTransaction } from './normalizer';
import { matchPlatformFingerprint } from './fingerprint';
import { classifyTransactionsWithNim, NimClassification } from './nim-classifier';
import { detectFraud } from './fraud-detector';
import { computeEconomicSignals } from './signals';
import { computeTrustScore } from './scorer';
import { appendEntryInternal } from '../ledger';
import { readFileSync } from 'fs';
import { createHash } from 'crypto';

export async function processStatementPipeline(
  statementId: string,
  filePath: string
): Promise<void> {
  return withWriteLock(async () => {
    const db = await getDb();

    try {
      // 1. Load file
      const fileBuffer = readFileSync(filePath);
      const fileHash = createHash('sha256').update(fileBuffer).digest('hex');

      // 2. Fetch statement details to get user_id and original file hash
      const statementQuery = db.exec(
        `SELECT user_id, file_hash FROM bank_statements WHERE id = ?`,
        [statementId]
      );
      if (statementQuery.length === 0 || statementQuery[0].values.length === 0) {
        throw new Error(`Statement ${statementId} not found in database`);
      }
      const userId = statementQuery[0].values[0][0] as string;
      const storedFileHash = statementQuery[0].values[0][1] as string;

      // Update status to processing
      db.run(
        `UPDATE bank_statements SET parse_status = 'processing' WHERE id = ?`,
        [statementId]
      );

      // 3. Parse PDF
      const parseResult = await parsePdf(fileBuffer);
      if (parseResult.isScanned && parseResult.text.length < 50) {
        db.run(
          `UPDATE bank_statements SET parse_status = 'failed', parse_confidence = ? WHERE id = ?`,
          [parseResult.confidence, statementId]
        );
        
        appendEntryInternal(db, userId, {
          event: 'statement_upload',
          description: 'Statement parsing failed - document scanned or empty text.',
          details: { statementId, status: 'failed' }
        });
        return;
      }

      // 4. Normalize transactions
      const normalized = normalizeStatementText(parseResult.text);
      if (normalized.length === 0) {
        db.run(
          `UPDATE bank_statements SET parse_status = 'failed', parse_confidence = 10 WHERE id = ?`,
          [statementId]
        );
        return;
      }

    // Determine statement period
    const sortedNormalized = [...normalized].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const periodStart = sortedNormalized[0].date;
    const periodEnd = sortedNormalized[sortedNormalized.length - 1].date;

    // Detect bank name from text keywords
    let bankName = 'Generic Bank';
    const textUpper = parseResult.text.toUpperCase();
    if (textUpper.includes('HDFC')) bankName = 'HDFC Bank';
    else if (textUpper.includes('STATE BANK OF INDIA') || textUpper.includes('SBI')) bankName = 'State Bank of India';
    else if (textUpper.includes('ICICI')) bankName = 'ICICI Bank';
    else if (textUpper.includes('AXIS')) bankName = 'Axis Bank';

    // 5. Match Platforms (Regex & NIM)
    const gigTransactions: { tx: NormalizedTransaction; platform: string; source: 'regex' | 'nim'; confidence: number }[] = [];
    const ambiguousTransactions: NormalizedTransaction[] = [];

    normalized.forEach(tx => {
      // We only care about credit transactions for gig income
      if (tx.type !== 'credit') return;

      const fMatch = matchPlatformFingerprint(tx.description);
      if (fMatch) {
        gigTransactions.push({
          tx,
          platform: fMatch.platform,
          source: 'regex',
          confidence: fMatch.confidence,
        });
      } else {
        // Let's filter ambiguous credits that look like payouts or UPI transfers
        const descUpper = tx.description.toUpperCase();
        if (
          descUpper.includes('UPI') ||
          descUpper.includes('IMPS') ||
          descUpper.includes('NEFT') ||
          descUpper.includes('PAYOUT') ||
          descUpper.includes('SETTLEMENT') ||
          descUpper.includes('SALARY') ||
          descUpper.includes('TRANSFER')
        ) {
          ambiguousTransactions.push(tx);
        }
      }
    });

    // Classify ambiguous with NIM
    if (ambiguousTransactions.length > 0) {
      const nimInput = ambiguousTransactions.map(tx => ({
        description: tx.description,
        amount: tx.amount,
      }));

      const nimResults = await classifyTransactionsWithNim(nimInput);
      
      nimResults.forEach((res, index) => {
        if (res.isGigIncome && res.platform) {
          gigTransactions.push({
            tx: ambiguousTransactions[index],
            platform: res.platform,
            source: 'nim',
            confidence: res.confidence,
          });
        }
      });
    }

    // 6. Save Transactions to DB
    normalized.forEach(tx => {
      const txId = generateId();
      const isGig = gigTransactions.some(gt => gt.tx.source_line === tx.source_line);
      const gtMatch = gigTransactions.find(gt => gt.tx.source_line === tx.source_line);

      db.run(
        `INSERT INTO transactions (
          id, statement_id, date, description_raw, amount, type, balance, 
          platform_detected, confidence, is_gig_income, classification_source
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          txId,
          statementId,
          tx.date,
          tx.description,
          tx.amount,
          tx.type,
          tx.balance || null,
          gtMatch?.platform || null,
          gtMatch?.confidence || 0,
          isGig ? 1 : 0,
          gtMatch ? gtMatch.source : 'unclassified',
        ]
      );

      // Create Evidence row if gig income
      if (isGig && gtMatch) {
        db.run(
          `INSERT INTO evidence (id, user_id, transaction_id, evidence_type, platform, amount, date, confidence) 
           VALUES (?, ?, ?, 'gig_income', ?, ?, ?, ?)`,
          [generateId(), userId, txId, gtMatch.platform, tx.amount, tx.date, gtMatch.confidence]
        );
      }
    });

    // 7. Fraud Detection
    const fraudFlags = detectFraud(normalized, fileHash, storedFileHash);
    
    // Clear old user fraud flags and insert new ones
    db.run(`DELETE FROM fraud_flags WHERE user_id = ?`, [userId]);
    fraudFlags.forEach(flag => {
      db.run(
        `INSERT INTO fraud_flags (id, user_id, flag_type, severity, details, penalty_points) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [generateId(), userId, flag.flag_type, flag.severity, flag.details, flag.penalty_points]
      );
    });

    // 8. Compute Economic Signals
    const activePlatformNames = Array.from(new Set(gigTransactions.map(gt => gt.platform)));
    const evidenceTxList = gigTransactions.map(gt => gt.tx);
    const signals = computeEconomicSignals(normalized, evidenceTxList);
    signals.income_sources = activePlatformNames.length;

    // Save Signals
    db.run(
      `INSERT OR REPLACE INTO signals (
        user_id, tenure_months, income_stability, consistency_score, major_gaps, growth_trend, income_sources, computed_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        userId,
        signals.tenure_months,
        signals.income_stability,
        signals.consistency_score,
        signals.major_gaps,
        signals.growth_trend,
        signals.income_sources,
      ]
    );

    // Update user platform list in users table
    db.run(
      `UPDATE users SET platforms = ? WHERE id = ?`,
      [JSON.stringify(activePlatformNames), userId]
    );

    // 9. Compute Score
    const scoreResult = computeTrustScore(signals, fraudFlags);
    
    // Save Score
    db.run(
      `INSERT INTO trust_scores (id, user_id, score, factors_json) VALUES (?, ?, ?, ?)`,
      [generateId(), userId, scoreResult.score, JSON.stringify(scoreResult.factors)]
    );

    // 10. Update Statement status
    const overallConfidence = Math.round(
      normalized.length > 0 ? (gigTransactions.length / normalized.length) * 100 : 0
    );

    const hasHighFraud = fraudFlags.some(f => f.severity === 'high');
    const parseStatus = hasHighFraud ? 'needs_review' : 'ready';

    db.run(
      `UPDATE bank_statements SET 
        bank_name = ?, 
        period_start = ?, 
        period_end = ?, 
        parse_status = ?, 
        parse_confidence = ? 
       WHERE id = ?`,
      [bankName, periodStart, periodEnd, parseStatus, overallConfidence || 90, statementId]
    );

    // 11. Write to immutable HMAC ledger
    appendEntryInternal(db, userId, {
      event: 'score_computation',
      description: `Trust score computed. Score: ${scoreResult.score}/100. Verification Status: ${parseStatus.toUpperCase()}.`,
      details: {
        statementId,
        score: scoreResult.score,
        signals,
        fraudFlagsCount: fraudFlags.length,
      },
    });

    console.log(`[PIPELINE] Processed statement ${statementId} successfully. Score: ${scoreResult.score}`);

  } catch (error: any) {
    console.error(`[PIPELINE] Pipeline crashed for statement ${statementId}:`, error);
    db.run(
      `UPDATE bank_statements SET parse_status = 'failed' WHERE id = ?`,
      [statementId]
    );
  }
  });
}
