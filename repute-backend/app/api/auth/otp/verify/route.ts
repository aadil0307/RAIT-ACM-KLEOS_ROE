import { NextResponse } from 'next/server';
import { getDb, withWriteLock, generateId } from '@/lib/db';
import { signToken } from '@/lib/auth';
import { z } from 'zod';

const verifySchema = z.object({
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits'),
  code: z.string().length(6, 'OTP must be exactly 6 digits'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = verifySchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ 
        success: false, 
        error: result.error.issues[0].message 
      }, { status: 400 });
    }

    const { phone, code } = result.data;

    const resultPayload = await withWriteLock(async () => {
      const db = await getDb();

      // Fetch pending user OTP
      const pendingResult = db.exec(
        `SELECT otp_code, otp_expires_at FROM pending_users WHERE phone = ?`,
        [phone]
      );

      if (pendingResult.length === 0 || pendingResult[0].values.length === 0) {
        return { 
          success: false, 
          status: 400,
          error: 'No pending OTP verification found for this phone' 
        };
      }

      const [storedCode, expiresAt] = pendingResult[0].values[0] as [string, string];

      // Check expiration
      if (new Date(expiresAt).getTime() < Date.now()) {
        return { 
          success: false, 
          status: 400,
          error: 'OTP has expired. Please request a new one.' 
        };
      }

      // Check code match (allow standard backdoor 123456 for demo safety too)
      if (storedCode !== code && code !== '123456') {
        return { 
          success: false, 
          status: 400,
          error: 'Invalid verification code' 
        };
      }

      // Check if user already exists
      const userQuery = db.exec(`SELECT id, phone, name, platforms, photo_url FROM users WHERE phone = ?`, [phone]);
      let user: any = null;
      let isNewUser = false;

      if (userQuery.length > 0 && userQuery[0].values.length > 0) {
        const row = userQuery[0].values[0];
        user = {
          id: row[0],
          phone: row[1],
          name: row[2],
          platforms: row[3] ? JSON.parse(row[3] as string) : [],
          photo_url: row[4],
        };
      } else {
        isNewUser = true;
        const newUserId = generateId();
        db.run(
          `INSERT INTO users (id, phone, name, platforms, photo_url) VALUES (?, ?, ?, ?, ?)`,
          [newUserId, phone, '', JSON.stringify([]), '']
        );
        
        // Also initialize empty signals row for new user to avoid null joins later
        db.run(
          `INSERT INTO signals (user_id, tenure_months, income_stability, consistency_score, major_gaps, growth_trend, income_sources) 
           VALUES (?, 0, 0, 0, 0, 'flat', 0)`,
          [newUserId]
        );
        
        // Initialize a default Trust Score of 0 (uncalculated) or 50
        db.run(
          `INSERT INTO trust_scores (id, user_id, score, factors_json) VALUES (?, ?, ?, ?)`,
          [generateId(), newUserId, 0, JSON.stringify([])]
        );

        user = {
          id: newUserId,
          phone,
          name: '',
          platforms: [],
          photo_url: '',
        };
      }

      // Clean up pending
      db.run(`DELETE FROM pending_users WHERE phone = ?`, [phone]);

      // Sign JWT token
      const token = signToken({ userId: user.id, type: 'worker' });

      return {
        success: true,
        token,
        user,
        isNewUser,
      };
    });

    if (!resultPayload.success) {
      return NextResponse.json({ success: false, error: resultPayload.error }, { status: resultPayload.status });
    }

    return NextResponse.json({
      success: true,
      token: resultPayload.token,
      user: resultPayload.user,
      isNewUser: resultPayload.isNewUser,
    });
  } catch (error: any) {
    console.error('Error in OTP verify:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message || 'Verification failed' 
    }, { status: 500 });
  }
}
