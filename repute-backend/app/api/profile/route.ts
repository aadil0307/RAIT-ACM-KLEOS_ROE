import { NextResponse } from 'next/server';
import { getDb, withWriteLock } from '@/lib/db';
import { authenticateWorker } from '@/lib/auth';
import { z } from 'zod';

const updateProfileSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  platforms: z.array(z.string()).optional(),
  photo_url: z.string().url('Invalid photo URL').or(z.literal('')).optional(),
});

export async function GET(request: Request) {
  console.log('[API] Received GET /api/profile request');
  try {
    const authResult = await authenticateWorker(request);
    if (!authResult) {
      console.log('[API] GET /api/profile Unauthorized');
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const userQuery = db.exec(`SELECT id, phone, name, platforms, photo_url FROM users WHERE id = ?`, [authResult.userId]);
    
    if (userQuery.length === 0 || userQuery[0].values.length === 0) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const row = userQuery[0].values[0];
    const user = {
      id: row[0],
      phone: row[1],
      name: row[2],
      platforms: row[3] ? JSON.parse(row[3] as string) : [],
      photo_url: row[4],
    };

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error('Error fetching profile:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const authResult = await authenticateWorker(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const result = updateProfileSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ 
        success: false, 
        error: result.error.issues[0].message 
      }, { status: 400 });
    }

    const { name, platforms, photo_url } = result.data;

    const user = await withWriteLock(async () => {
      const db = await getDb();

      // Build update dynamic query
      const updates: string[] = [];
      const params: any[] = [];

      if (name !== undefined) {
        updates.push('name = ?');
        params.push(name);
      }
      if (platforms !== undefined) {
        updates.push('platforms = ?');
        params.push(JSON.stringify(platforms));
      }
      if (photo_url !== undefined) {
        updates.push('photo_url = ?');
        params.push(photo_url);
      }

      if (updates.length > 0) {
        params.push(authResult.userId);
        db.run(
          `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
          params
        );
      }

      // Get updated profile
      const userQuery = db.exec(`SELECT id, phone, name, platforms, photo_url FROM users WHERE id = ?`, [authResult.userId]);
      const row = userQuery[0].values[0];
      return {
        id: row[0],
        phone: row[1],
        name: row[2],
        platforms: row[3] ? JSON.parse(row[3] as string) : [],
        photo_url: row[4],
      };
    });

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error('Error updating profile:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
