import { NextResponse } from 'next/server';
import { getDb, withWriteLock, generateId } from '@/lib/db';
import { authenticateWorker } from '@/lib/auth';
import { appendEntryInternal } from '@/lib/ledger';
import { computeEconomicSignals } from '@/lib/extraction/signals';
import { computeTrustScore } from '@/lib/extraction/scorer';
import { NormalizedTransaction } from '@/lib/extraction/normalizer';

const syntheticTransactions: NormalizedTransaction[] = [
  // Jan 2026
  { date: '2026-01-05', description: 'UBER INDIA PAYOUT', amount: 4800, type: 'credit', balance: 5000, source_line: 1 },
  { date: '2026-01-07', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 5500, type: 'credit', balance: 10500, source_line: 2 },
  { date: '2026-01-12', description: 'UBER INDIA PAYOUT', amount: 4600, type: 'credit', balance: 14000, source_line: 3 },
  { date: '2026-01-14', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6200, type: 'credit', balance: 20200, source_line: 4 },
  { date: '2026-01-19', description: 'UBER INDIA PAYOUT', amount: 5100, type: 'credit', balance: 24300, source_line: 5 },
  { date: '2026-01-21', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 5800, type: 'credit', balance: 30100, source_line: 6 },
  { date: '2026-01-26', description: 'UBER INDIA PAYOUT', amount: 4700, type: 'credit', balance: 33800, source_line: 7 },
  { date: '2026-01-28', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6100, type: 'credit', balance: 39900, source_line: 8 },

  // Feb 2026
  { date: '2026-02-02', description: 'UBER INDIA PAYOUT', amount: 4900, type: 'credit', balance: 42800, source_line: 9 },
  { date: '2026-02-04', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 5900, type: 'credit', balance: 48700, source_line: 10 },
  { date: '2026-02-09', description: 'UBER INDIA PAYOUT', amount: 5300, type: 'credit', balance: 53000, source_line: 11 },
  { date: '2026-02-11', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6400, type: 'credit', balance: 59400, source_line: 12 },
  { date: '2026-02-16', description: 'UBER INDIA PAYOUT', amount: 4500, type: 'credit', balance: 62900, source_line: 13 },
  { date: '2026-02-18', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 5700, type: 'credit', balance: 68600, source_line: 14 },
  { date: '2026-02-23', description: 'UBER INDIA PAYOUT', amount: 5200, type: 'credit', balance: 72800, source_line: 15 },
  { date: '2026-02-25', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6050, type: 'credit', balance: 78850, source_line: 16 },

  // Mar 2026
  { date: '2026-03-02', description: 'UBER INDIA PAYOUT', amount: 4800, type: 'credit', balance: 82650, source_line: 17 },
  { date: '2026-03-04', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 5850, type: 'credit', balance: 88500, source_line: 18 },
  { date: '2026-03-09', description: 'UBER INDIA PAYOUT', amount: 5000, type: 'credit', balance: 92500, source_line: 19 },
  { date: '2026-03-11', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6150, type: 'credit', balance: 98650, source_line: 20 },
  { date: '2026-03-16', description: 'UBER INDIA PAYOUT', amount: 5400, type: 'credit', balance: 103050, source_line: 21 },
  { date: '2026-03-18', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 5900, type: 'credit', balance: 108950, source_line: 22 },
  { date: '2026-03-23', description: 'UBER INDIA PAYOUT', amount: 4700, type: 'credit', balance: 112650, source_line: 23 },
  { date: '2026-03-25', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6300, type: 'credit', balance: 118950, source_line: 24 },

  // Apr 2026 (realistic gap in Swiggy payouts for 2.5 weeks)
  { date: '2026-04-01', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6200, type: 'credit', balance: 125150, source_line: 25 },
  { date: '2026-04-06', description: 'UBER INDIA PAYOUT', amount: 5100, type: 'credit', balance: 130250, source_line: 26 },
  // Gap here: no payouts from April 6 to April 24 (18 days gap)
  { date: '2026-04-24', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 5950, type: 'credit', balance: 136200, source_line: 27 },
  { date: '2026-04-27', description: 'UBER INDIA PAYOUT', amount: 4900, type: 'credit', balance: 141100, source_line: 28 },
  { date: '2026-04-29', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6100, type: 'credit', balance: 147200, source_line: 29 },

  // May 2026
  { date: '2026-05-04', description: 'UBER INDIA PAYOUT', amount: 5250, type: 'credit', balance: 152450, source_line: 30 },
  { date: '2026-05-06', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6000, type: 'credit', balance: 158450, source_line: 31 },
  { date: '2026-05-11', description: 'UBER INDIA PAYOUT', amount: 5150, type: 'credit', balance: 163600, source_line: 32 },
  { date: '2026-05-13', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6350, type: 'credit', balance: 169950, source_line: 33 },
  { date: '2026-05-18', description: 'UBER INDIA PAYOUT', amount: 5300, type: 'credit', balance: 175250, source_line: 34 },
  { date: '2026-05-20', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 5800, type: 'credit', balance: 181050, source_line: 35 },
  { date: '2026-05-25', description: 'UBER INDIA PAYOUT', amount: 4950, type: 'credit', balance: 186000, source_line: 36 },
  { date: '2026-05-27', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6250, type: 'credit', balance: 192250, source_line: 37 },

  // June 2026
  { date: '2026-06-01', description: 'UBER INDIA PAYOUT', amount: 5100, type: 'credit', balance: 197350, source_line: 38 },
  { date: '2026-06-03', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6000, type: 'credit', balance: 203350, source_line: 39 },
  { date: '2026-06-08', description: 'UBER INDIA PAYOUT', amount: 5300, type: 'credit', balance: 208650, source_line: 40 },
  { date: '2026-06-10', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6100, type: 'credit', balance: 214750, source_line: 41 },
  { date: '2026-06-15', description: 'UBER INDIA PAYOUT', amount: 5050, type: 'credit', balance: 219800, source_line: 42 },
  { date: '2026-06-17', description: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', amount: 6300, type: 'credit', balance: 226100, source_line: 43 },
];

export async function POST(request: Request) {
  try {
    const authResult = await authenticateWorker(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const userId = authResult.userId;

    const result = await withWriteLock(async () => {
      const db = await getDb();

      // 1. Run EXISTING economic signals calculations
      // computeEconomicSignals expects: (allTransactions, gigTransactions)
      // Since all our synthetic transactions are gig credits, we pass them as both arguments
      const signals = computeEconomicSignals(syntheticTransactions, syntheticTransactions);
      signals.income_sources = 2; // SWIGGY & UBER

      // 2. Save/Update signals in DB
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

      // 3. Update user platforms
      db.run(
        `UPDATE users SET platforms = ? WHERE id = ?`,
        [JSON.stringify(['SWIGGY', 'UBER']), userId]
      );

      // 4. Compute trust score (no fraud flags in AA simulation)
      const scoreResult = computeTrustScore(signals, []);

      // 5. Save score in DB
      db.run(
        `INSERT INTO trust_scores (id, user_id, score, factors_json) VALUES (?, ?, ?, ?)`,
        [generateId(), userId, scoreResult.score, JSON.stringify(scoreResult.factors)]
      );

      // 6. Write custom event to ledger
      appendEntryInternal(db, userId, {
        event: 'aa_consent_simulated',
        description: `Simulated Account Aggregator consent approved. Trust score computed. Score: ${scoreResult.score}/100.`,
        details: {
          score: scoreResult.score,
          signals,
          flow: 'Account Aggregator Sandbox',
        },
      });

      return { score: scoreResult.score };
    });

    return NextResponse.json({
      success: true,
      score: result.score,
      message: 'Account Aggregator simulation complete.',
    });

  } catch (error: any) {
    console.error('Error in AA simulation API:', error);
    return NextResponse.json({ success: false, error: error.message || 'Simulation failed' }, { status: 500 });
  }
}
