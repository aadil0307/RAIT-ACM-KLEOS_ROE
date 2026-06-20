import { NextResponse } from 'next/server';
import { getEntriesForUser, verifyChain } from '@/lib/ledger';
import { authenticateWorker } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const authResult = await authenticateWorker(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const entries = await getEntriesForUser(authResult.userId);
    const isChainValid = await verifyChain(authResult.userId);

    return NextResponse.json({
      success: true,
      ledger: entries.reverse(), // Show newest first in UI
      chainVerified: isChainValid,
    });
  } catch (error: any) {
    console.error('Error fetching ledger:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
