import { NextResponse } from 'next/server';
import { getDb, withWriteLock, generateId } from '@/lib/db';
import { authenticateInstitution } from '@/lib/auth';
import { appendEntryInternal } from '@/lib/ledger';
import { z } from 'zod';

const actionSchema = z.object({
  action: z.enum(['approve', 'decline']),
  notes: z.string().optional(),
});

export async function POST(
  request: Request,
  props: { params: Promise<{ token: string }> }
) {
  try {
    const authResult = await authenticateInstitution(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { token } = await props.params; // share_token
    const body = await request.json();
    const result = actionSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ 
        success: false, 
        error: result.error.issues[0].message 
      }, { status: 400 });
    }

    const { action, notes } = result.data;

    const actionResult = await withWriteLock(async () => {
      const db = await getDb();

      // Query share and institution details by share_token
      const shareQuery = db.exec(
        `SELECT id, user_id, institution_type, status FROM shares WHERE share_token = ?`,
        [token]
      );

      if (shareQuery.length === 0 || shareQuery[0].values.length === 0) {
        return { error: 'Share record not found', status: 404 };
      }

      const [shareId, userId, instType, currentStatus] = shareQuery[0].values[0] as [string, string, string, string];

      const instDetailsQuery = db.exec(
        `SELECT name FROM institutions WHERE id = ?`,
        [authResult.institutionId]
      );
      const instName = instDetailsQuery[0].values[0][0] as string;

      // Update share status
      const statusMap = {
        approve: 'approved',
        decline: 'declined',
      } as const;

      const newStatus = statusMap[action];

      db.run(
        `UPDATE shares SET status = ? WHERE id = ?`,
        [newStatus, shareId]
      );

      // Save institution action
      const actionId = generateId();
      db.run(
        `INSERT INTO institution_actions (id, share_id, institution_id, action, notes) 
         VALUES (?, ?, ?, ?, ?)`,
        [actionId, shareId, authResult.institutionId, action, notes || '']
      );

      // Append to worker's immutable HMAC ledger using internal method
      appendEntryInternal(db, userId as string, {
        event: 'institution_action',
        description: `Application ${action.toUpperCase()} by ${instName} (${(instType as string).toUpperCase()}). Notes: ${notes || 'None'}`,
        details: {
          shareId,
          action,
          notes,
          institutionName: instName,
          institutionType: instType,
        },
      });

      return { newStatus };
    });

    if (actionResult.error) {
      return NextResponse.json({ success: false, error: actionResult.error }, { status: actionResult.status });
    }

    return NextResponse.json({
      success: true,
      message: `Successfully marked share status as ${actionResult.newStatus}`,
    });

  } catch (error: any) {
    console.error('Error executing share action:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
