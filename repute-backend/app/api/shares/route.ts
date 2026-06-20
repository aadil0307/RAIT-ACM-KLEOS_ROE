import { NextResponse } from 'next/server';
import { getDb, withWriteLock, generateId } from '@/lib/db';
import { authenticateWorker } from '@/lib/auth';
import { appendEntryInternal } from '@/lib/ledger';
import { z } from 'zod';

const createShareSchema = z.object({
  institutionType: z.enum(['bank', 'nbfc', 'landlord', 'insurer']),
});

export async function POST(request: Request) {
  try {
    const authResult = await authenticateWorker(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const result = createShareSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ 
        success: false, 
        error: result.error.issues[0].message 
      }, { status: 400 });
    }

    const { institutionType } = result.data;

    const shareData = await withWriteLock(async () => {
      const db = await getDb();

      // Get latest score and factors snapshot
      const scoreQuery = db.exec(
        `SELECT score, factors_json FROM trust_scores WHERE user_id = ? ORDER BY computed_at DESC LIMIT 1`,
        [authResult.userId]
      );

      let score = 0;
      let factors = '[]';
      if (scoreQuery.length > 0 && scoreQuery[0].values.length > 0) {
        score = scoreQuery[0].values[0][0] as number;
        factors = (scoreQuery[0].values[0][1] as string) || '[]';
      }

      // Get user details
      const userQuery = db.exec(
        `SELECT name, phone, platforms FROM users WHERE id = ?`,
        [authResult.userId]
      );
      let name = '';
      let phone = '';
      let platforms = [];
      if (userQuery.length > 0 && userQuery[0].values.length > 0) {
        name = (userQuery[0].values[0][0] as string) || '';
        phone = (userQuery[0].values[0][1] as string) || '';
        platforms = userQuery[0].values[0][2] ? JSON.parse(userQuery[0].values[0][2] as string) : [];
      }

      // Generate token and save
      const shareId = generateId();
      // Simple 8-char uppercase string for easy user sharing
      const shareToken = Math.random().toString(36).substring(2, 10).toUpperCase();

      const sharedFields = {
        name,
        phone,
        platforms,
      };

      db.run(
        `INSERT INTO shares (id, user_id, institution_type, shared_fields_json, share_token, score_snapshot, factors_snapshot, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [shareId, authResult.userId, institutionType, JSON.stringify(sharedFields), shareToken, score, factors]
      );

      // Log to HMAC Ledger using internal method
      appendEntryInternal(db, authResult.userId, {
        event: 'profile_share',
        description: `Shared trust profile with ${institutionType.toUpperCase()}. Share Token: ${shareToken}`,
        details: {
          shareId,
          institutionType,
          shareToken,
          scoreSnapshot: score,
        },
      });

      return { shareId, shareToken };
    });

    return NextResponse.json({
      success: true,
      shareId: shareData.shareId,
      shareToken: shareData.shareToken,
    });

  } catch (error: any) {
    console.error('Error sharing profile:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
