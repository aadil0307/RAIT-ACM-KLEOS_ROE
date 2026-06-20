export interface NormalizedTransaction {
  date: string;        // ISO 8601 YYYY-MM-DD
  description: string; // cleaned uppercase
  amount: number;      // positive
  type: 'credit' | 'debit';
  balance?: number;
  source_line: string;
}

// Common Indian Date formats:
// 12/03/24, 12/03/2024, 12-03-2024, 12-Mar-2024, 12 Mar 2024
const DATE_REGEXES = [
  /(\d{2})[-/](\d{2})[-/](\d{2,4})/, // 12/03/24 or 12/03/2024
  /(\d{1,2})[- ]([A-Za-z]{3})[- ](\d{2,4})/, // 12 Mar 2024 or 12-Mar-24
];

const MONTH_MAP: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function parseDate(dateStr: string): string | null {
  // Try DD/MM/YYYY
  let match = dateStr.match(DATE_REGEXES[0]);
  if (match) {
    let [_, d, m, y] = match;
    if (y.length === 2) {
      y = '20' + y; // Assume 20xx
    }
    return `${y}-${m}-${d}`;
  }

  // Try DD-MMM-YYYY
  match = dateStr.match(DATE_REGEXES[1]);
  if (match) {
    let [_, d, mStr, y] = match;
    if (y.length === 2) {
      y = '20' + y;
    }
    const m = MONTH_MAP[mStr.toLowerCase().slice(0, 3)];
    if (m) {
      const dStr = d.padStart(2, '0');
      return `${y}-${m}-${dStr}`;
    }
  }

  return null;
}

export function normalizeStatementText(text: string): NormalizedTransaction[] {
  const lines = text.split('\n');
  const transactions: NormalizedTransaction[] = [];
  let lastBalance: number | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Check if line contains a date pattern at the beginning or near
    const dateMatch = trimmed.match(/^(\d{1,2}[-/ ]\d{2}[-/ ]\d{2,4})|(\d{1,2}[-/ ][A-Za-z]{3}[-/ ]\d{2,4})/);
    if (!dateMatch) {
      const dateSearch = trimmed.slice(0, 15).match(/(\d{1,2}[-/ ]\d{1,2}[-/ ]\d{2,4})|(\d{1,2}[-/ ][A-Za-z]{3}[-/ ]\d{2,4})/);
      if (!dateSearch) continue;
    }

    const matchedDateStr = dateMatch ? dateMatch[0] : trimmed.slice(0, 15).match(/(\d{1,2}[-/ ]\d{1,2}[-/ ]\d{2,4})|(\d{1,2}[-/ ][A-Za-z]{3}[-/ ]\d{2,4})/)?.[0];
    if (!matchedDateStr) continue;

    const isoDate = parseDate(matchedDateStr);
    if (!isoDate) continue;

    const remainder = trimmed.replace(matchedDateStr, '').trim();

    const numbersMatch = remainder.match(/(-?\d[\d,]*\.\d{2})|(\(\d[\d,]*\.\d{2}\))/g);
    if (!numbersMatch || numbersMatch.length === 0) continue;

    const parseNumber = (str: string): number => {
      const clean = str.replace(/,/g, '');
      if (clean.startsWith('(') && clean.endsWith(')')) {
        return -parseFloat(clean.slice(1, -1));
      }
      return parseFloat(clean);
    };

    const numbers = numbersMatch.map(n => parseNumber(n));

    let amount = 0;
    let balance: number | undefined = undefined;

    if (numbers.length >= 2) {
      balance = numbers[numbers.length - 1];
      amount = numbers[numbers.length - 2];
    } else {
      amount = numbers[0];
    }

    // Clean description
    let description = remainder;
    numbersMatch.forEach(n => {
      description = description.replace(n, '');
    });
    
    description = description
      .replace(/\b(CR|DR|Cr|Dr)\b/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();

    if (description.length < 3) {
      description = 'UNKNOWN TRANSACTION';
    }

    // Handle OPENING BALANCE lines
    if (description.includes('OPENING BALANCE') || description.includes('OPENING BAL')) {
      lastBalance = balance !== undefined ? balance : amount;
      continue;
    }

    // Determine type (credit vs debit)
    const uppercaseLine = trimmed.toUpperCase();
    const isCreditKeyword = 
      uppercaseLine.includes(' CR ') || 
      uppercaseLine.endsWith(' CR') ||
      uppercaseLine.includes('CREDIT') ||
      uppercaseLine.includes('DEPOSIT') ||
      uppercaseLine.includes('REFUND') ||
      uppercaseLine.includes('CASH DEP') ||
      uppercaseLine.includes('PAYOUT') ||
      uppercaseLine.includes('SWIGGY PAYOUT') ||
      uppercaseLine.includes('UBER INDIA PAY');

    let type: 'credit' | 'debit' = 'debit';
    if (balance !== undefined && lastBalance !== null) {
      const diff = balance - lastBalance;
      if (Math.abs(diff - amount) < 0.05) {
        type = 'credit';
      } else if (Math.abs(diff + amount) < 0.05) {
        type = 'debit';
      } else {
        type = isCreditKeyword ? 'credit' : 'debit';
      }
    } else {
      type = isCreditKeyword ? 'credit' : 'debit';
    }

    if (balance !== undefined) {
      lastBalance = balance;
    }

    transactions.push({
      date: isoDate,
      description,
      amount,
      type,
      balance,
      source_line: trimmed,
    });
  }

  return transactions;
}
