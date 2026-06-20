import { NextResponse } from 'next/server';
import { getDb, withWriteLock } from '@/lib/db';
import { generateOtp } from '@/lib/auth';
import { z } from 'zod';

const signupSchema = z.object({
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = signupSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ 
        success: false, 
        error: result.error.issues[0].message 
      }, { status: 400 });
    }

    const { phone } = result.data;

    const responsePayload = await withWriteLock(async () => {
      const db = await getDb();

      // Check if user already exists
      const userResult = db.exec(`SELECT id, name FROM users WHERE phone = ?`, [phone]);
      const userExists = userResult.length > 0 && userResult[0].values.length > 0;

      // Generate OTP
      const otp = generateOtp();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

      // Upsert pending_users
      db.run(
        `INSERT INTO pending_users (phone, otp_code, otp_expires_at) 
         VALUES (?, ?, ?) 
         ON CONFLICT(phone) DO UPDATE SET otp_code = excluded.otp_code, otp_expires_at = excluded.otp_expires_at`,
        [phone, otp, expiresAt]
      );

      console.log(`[AUTH] OTP for ${phone} is ${otp}`);

      const payload: any = {
        success: true,
        message: 'OTP generated successfully',
        isNewUser: !userExists,
      };

      // Return OTP in response for easier demo testing
      if (process.env.NODE_ENV !== 'production' || true) {
        payload.otp = otp;
      }
      return payload;
    });

    return NextResponse.json(responsePayload);
  } catch (error: any) {
    console.error('Error in signup:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message || 'Signup failed' 
    }, { status: 500 });
  }
}
