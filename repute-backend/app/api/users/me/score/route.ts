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
    const scoreQuery = db.exec(
      `SELECT score, factors_json FROM trust_scores WHERE user_id = ? ORDER BY computed_at DESC LIMIT 1`,
      [authResult.userId]
    );

    let score = 0;
    let factors = [];

    if (scoreQuery.length > 0 && scoreQuery[0].values.length > 0) {
      const row = scoreQuery[0].values[0];
      score = row[0] as number;
      factors = row[1] ? JSON.parse(row[1] as string) : [];
    }

    return NextResponse.json({ success: true, score, factors });
  } catch (error: any) {
    console.error('Error fetching score:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
