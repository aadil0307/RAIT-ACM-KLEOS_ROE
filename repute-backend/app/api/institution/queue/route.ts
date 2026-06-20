import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authenticateInstitution } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const authResult = await authenticateInstitution(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();

    // Find institution type
    const instQuery = db.exec(`SELECT type FROM institutions WHERE id = ?`, [authResult.institutionId]);
    if (instQuery.length === 0 || instQuery[0].values.length === 0) {
      return NextResponse.json({ success: false, error: 'Institution not found' }, { status: 404 });
    }
    const instType = instQuery[0].values[0][0] as string;

    // Get queue shares joined with users details
    const queueQuery = db.exec(
      `SELECT s.id, s.user_id, s.shared_fields_json, s.share_token, s.score_snapshot, s.status, s.created_at, u.name 
       FROM shares s
       JOIN users u ON s.user_id = u.id
       WHERE s.institution_type = ? 
       ORDER BY s.created_at DESC`,
      [instType]
    );

    const queue: any[] = [];
    if (queueQuery.length > 0 && queueQuery[0].values.length > 0) {
      queueQuery[0].values.forEach((row: any) => {
        queue.push({
          id: row[0],
          userId: row[1],
          sharedFields: row[2] ? JSON.parse(row[2] as string) : {},
          shareToken: row[3],
          scoreSnapshot: row[4],
          status: row[5],
          createdAt: row[6],
          userName: row[7] || 'Unknown Worker',
        });
      });
    }

    return NextResponse.json({
      success: true,
      queue,
    });

  } catch (error: any) {
    console.error('Error fetching institution queue:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
