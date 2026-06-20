import { NextResponse } from 'next/server';
import { getDb, withWriteLock, generateId } from '@/lib/db';
import { authenticateWorker } from '@/lib/auth';
import { appendEntryInternal } from '@/lib/ledger';
import { processStatementPipeline } from '@/lib/extraction/pipeline';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { createHash } from 'crypto';

export async function POST(request: Request) {
  try {
    const authResult = await authenticateWorker(request);
    if (!authResult) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    
    if (!file) {
      return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileHash = createHash('sha256').update(buffer).digest('hex');

    // Create uploads directory if not exists
    const uploadsDir = join(process.cwd(), 'uploads');
    if (!existsSync(uploadsDir)) {
      mkdirSync(uploadsDir, { recursive: true });
    }

    const statementId = generateId();
    const filename = `${statementId}.pdf`;
    const filePath = join(uploadsDir, filename);

    // Save PDF
    writeFileSync(filePath, buffer);

    const result = await withWriteLock(async () => {
      const db = await getDb();

      // Check if statement with same hash already uploaded by user to prevent duplicate statement fraud
      const dupCheck = db.exec(
        `SELECT id FROM bank_statements WHERE user_id = ? AND file_hash = ?`,
        [authResult.userId, fileHash]
      );

      if (dupCheck.length > 0 && dupCheck[0].values.length > 0) {
        return { duplicate: true };
      }

      // Insert statement record
      db.run(
        `INSERT INTO bank_statements (id, user_id, file_hash, bank_name, period_start, period_end, parse_status, parse_confidence) 
         VALUES (?, ?, ?, ?, ?, ?, 'processing', 0)`,
        [statementId, authResult.userId, fileHash, '', '', '']
      );

      // Log the upload event to the ledger
      appendEntryInternal(db, authResult.userId, {
        event: 'statement_upload',
        description: `Uploaded bank statement. Filename: ${file.name}. Hash: ${fileHash.slice(0, 10)}...`,
        details: {
          statementId,
          fileName: file.name,
          fileSize: file.size,
          fileHash,
        },
      });

      return { duplicate: false };
    });

    if (result.duplicate) {
      return NextResponse.json({ 
        success: false, 
        error: 'This bank statement has already been uploaded.' 
      }, { status: 400 });
    }

    // Run processing asynchronously so HTTP returns immediately
    // Next.js App Router allows this since we don't await the promise
    processStatementPipeline(statementId, filePath)
      .then(() => console.log(`Statement ${statementId} processing complete`))
      .catch(err => console.error(`Statement ${statementId} processing crashed:`, err));

    return NextResponse.json({
      success: true,
      statementId,
      message: 'Statement uploaded and processing started.',
    });

  } catch (error: any) {
    console.error('Error in statement upload API:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message || 'File upload failed' 
    }, { status: 500 });
  }
}
