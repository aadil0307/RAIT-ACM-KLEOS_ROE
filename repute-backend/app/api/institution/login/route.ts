import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { signToken } from '@/lib/auth';
import { compareSync } from 'bcryptjs';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = loginSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ 
        success: false, 
        error: result.error.issues[0].message 
      }, { status: 400 });
    }

    const { email, password } = result.data;
    const db = await getDb();

    // Query institution
    const instQuery = db.exec(
      `SELECT id, name, type, email, password_hash FROM institutions WHERE email = ?`,
      [email]
    );

    if (instQuery.length === 0 || instQuery[0].values.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Invalid email or password' 
      }, { status: 401 });
    }

    const row = instQuery[0].values[0];
    const institution = {
      id: row[0] as string,
      name: row[1] as string,
      type: row[2] as string,
      email: row[3] as string,
      passwordHash: row[4] as string,
    };

    // Compare passwords
    const isValid = compareSync(password, institution.passwordHash);
    if (!isValid) {
      return NextResponse.json({ 
        success: false, 
        error: 'Invalid email or password' 
      }, { status: 401 });
    }

    // Sign JWT token
    const token = signToken({ userId: institution.id, type: 'institution' });

    return NextResponse.json({
      success: true,
      token,
      institution: {
        id: institution.id,
        name: institution.name,
        type: institution.type,
        email: institution.email,
      },
    });
  } catch (error: any) {
    console.error('Error in institution login:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message || 'Login failed' 
    }, { status: 500 });
  }
}
