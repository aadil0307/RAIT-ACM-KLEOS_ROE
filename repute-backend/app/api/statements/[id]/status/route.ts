import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateWorker } from '@/lib/auth';

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await authenticateWorker(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await props.params;
    const db = await getDb();

    // Query statement details
    const stmtQuery = db.exec(
      `SELECT user_id, parse_status, parse_confidence, bank_name, period_start, period_end 
       FROM bank_statements WHERE id = ?`,
      [id]
    );

    if (stmtQuery.length === 0 || stmtQuery[0].values.length === 0) {
      return NextResponse.json({ success: false, error: 'Statement not found' }, { status: 404 });
    }

    const row = stmtQuery[0].values[0];
    const [userId, parseStatus, parseConfidence, bankName, periodStart, periodEnd] = row;

    if (userId !== authResult.userId) {
      return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      parse_status: parseStatus,
      parse_confidence: parseConfidence,
      bank_name: bankName,
      period_start: periodStart,
      period_end: periodEnd,
    });

  } catch (error: any) {
    console.error('Error fetching statement status:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
