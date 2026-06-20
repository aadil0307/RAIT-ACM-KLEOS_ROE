import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateWorker } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const authResult = await authenticateWorker(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const signalsQuery = db.exec(
      `SELECT tenure_months, income_stability, consistency_score, major_gaps, growth_trend, income_sources 
       FROM signals WHERE user_id = ?`,
      [authResult.userId]
    );

    let signals = {
      tenure_months: 0,
      income_stability: 0,
      consistency_score: 0,
      major_gaps: 0,
      growth_trend: 'flat',
      income_sources: 0,
    };

    if (signalsQuery.length > 0 && signalsQuery[0].values.length > 0) {
      const row = signalsQuery[0].values[0];
      signals = {
        tenure_months: row[0] as number,
        income_stability: row[1] as number,
        consistency_score: row[2] as number,
        major_gaps: row[3] as number,
        growth_trend: row[4] as 'positive' | 'flat' | 'negative',
        income_sources: row[5] as number,
      };
    }

    return NextResponse.json({ success: true, signals });
  } catch (error: any) {
    console.error('Error fetching signals:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
