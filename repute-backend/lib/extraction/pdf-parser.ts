import { PDFParse } from 'pdf-parse';

export interface ParseResult {
  text: string;
  isScanned: boolean;
  confidence: number;
}

export async function parsePdf(fileBuffer: Buffer): Promise<ParseResult> {
  const parser = new PDFParse({ data: fileBuffer });
  try {
    const data = await parser.getText();
    const text = data.text || '';
    
    // Check if the PDF is scanned or has very little text
    const cleanText = text.replace(/\s+/g, ' ').trim();
    const isScanned = cleanText.length < 100;
    
    return {
      text,
      isScanned,
      confidence: isScanned ? 20 : 95,
    };
  } catch (error) {
    console.error('Error parsing PDF with pdf-parse:', error);
    // If it fails to parse, return empty and flag as scanned
    return {
      text: '',
      isScanned: true,
      confidence: 10,
    };
  } finally {
    await parser.destroy().catch(() => {});
  }
}
