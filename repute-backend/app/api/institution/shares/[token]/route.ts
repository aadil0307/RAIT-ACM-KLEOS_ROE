import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateInstitution } from '@/lib/auth';
import { getEntriesForUser, verifyChain } from '@/lib/ledger';

export async function GET(
  request: Request,
  props: { params: Promise<{ token: string }> }
) {
  try {
    const authResult = await authenticateInstitution(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { token } = await props.params;
    const db = await getDb();

    // Query share record
    const shareQuery = db.exec(
      `SELECT id, user_id, shared_fields_json, score_snapshot, factors_snapshot, status, created_at 
       FROM shares WHERE share_token = ?`,
      [token.toUpperCase()]
    );

    if (shareQuery.length === 0 || shareQuery[0].values.length === 0) {
      return NextResponse.json({ success: false, error: 'Shared profile not found' }, { status: 404 });
    }

    const row = shareQuery[0].values[0];
    const shareId = row[0] as string;
    const userId = row[1] as string;
    const sharedFields = row[2] ? JSON.parse(row[2] as string) : {};
    const scoreSnapshot = row[3] as number;
    const factorsSnapshot = row[4] ? JSON.parse(row[4] as string) : [];
    const status = row[5] as string;
    const createdAt = row[6] as string;

    // Get signals
    const sigQuery = db.exec(
      `SELECT tenure_months, income_stability, consistency_score, major_gaps, growth_trend, income_sources 
       FROM signals WHERE user_id = ?`,
      [userId]
    );

    let signals = null;
    if (sigQuery.length > 0 && sigQuery[0].values.length > 0) {
      const sRow = sigQuery[0].values[0];
      signals = {
        tenure_months: sRow[0],
        income_stability: sRow[1],
        consistency_score: sRow[2],
        major_gaps: sRow[3],
        growth_trend: sRow[4],
        income_sources: sRow[5],
      };
    }

    // Get fraud flags
    const fraudQuery = db.exec(
      `SELECT flag_type, severity, details, penalty_points FROM fraud_flags WHERE user_id = ?`,
      [userId]
    );
    const fraudFlags: any[] = [];
    if (fraudQuery.length > 0 && fraudQuery[0].values.length > 0) {
      fraudQuery[0].values.forEach((fRow: any) => {
        fraudFlags.push({
          flag_type: fRow[0],
          severity: fRow[1],
          details: fRow[2],
          penalty_points: fRow[3],
        });
      });
    }

    // Fetch ledger entries for full verification trail
    const ledger = await getEntriesForUser(userId);
    const chainVerified = await verifyChain(userId);

    return NextResponse.json({
      success: true,
      share: {
        id: shareId,
        userId,
        sharedFields,
        scoreSnapshot,
        factorsSnapshot,
        status,
        createdAt,
        token: token.toUpperCase(),
      },
      signals,
      fraudFlags,
      ledger: ledger.reverse(), // Show newest first
      chainVerified,
    });

  } catch (error: any) {
    console.error('Error fetching share detail:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
