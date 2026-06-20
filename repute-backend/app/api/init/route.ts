import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { seedInstitutions } from '@/lib/seed';

export async function GET() {
  try {
    console.log('Initializing database schema and seeding demo data...');
    // getDb will run schema.sql if database doesn't exist
    await getDb();
    
    // Seed institutions
    await seedInstitutions();
    
    return NextResponse.json({ 
      success: true, 
      message: 'Database initialized and seeded successfully.' 
    });
  } catch (error: any) {
    console.error('Error initializing database:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message || 'Failed to initialize database' 
    }, { status: 500 });
  }
}
