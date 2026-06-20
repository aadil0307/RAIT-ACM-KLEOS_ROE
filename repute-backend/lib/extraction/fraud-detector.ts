import { NormalizedTransaction } from './normalizer';

export interface FraudFlagResult {
  flag_type: string;
  severity: 'low' | 'medium' | 'high';
  details: string;
  penalty_points: number;
}

export function detectFraud(
  transactions: NormalizedTransaction[],
  uploadedFileHash: string,
  storedFileHash?: string
): FraudFlagResult[] {
  const flags: FraudFlagResult[] = [];

  // Check 1: Statement Tampering (Hash mismatch)
  if (storedFileHash && uploadedFileHash !== storedFileHash) {
    flags.push({
      flag_type: 'STATEMENT_TAMPER',
      severity: 'high',
      details: `File hash mismatch detected. Re-hashed value does not match database record.`,
      penalty_points: 50,
    });
  }

  // Group transactions by date for circular transfer and duplicate checks
  const credits = transactions.filter(t => t.type === 'credit');
  const debits = transactions.filter(t => t.type === 'debit');

  // Check 2: Salary Masquerade
  // Same payer description, same amount ±2%, same day-of-month (±2 days), >= 3 times
  const creditGroups: Record<string, NormalizedTransaction[]> = {};
  credits.forEach(tx => {
    // Group by cleaned description keywords (e.g. "SALARY", "TRANSFER")
    const key = tx.description.slice(0, 15);
    if (!creditGroups[key]) creditGroups[key] = [];
    creditGroups[key].push(tx);
  });

  for (const [key, group] of Object.entries(creditGroups)) {
    if (group.length < 3) continue;

    // Check if amounts are within 2% and days-of-month are similar
    for (let i = 0; i < group.length; i++) {
      let matchCount = 1;
      const t1 = group[i];
      const date1 = new Date(t1.date);
      const dom1 = date1.getDate();

      for (let j = i + 1; j < group.length; j++) {
        const t2 = group[j];
        const date2 = new Date(t2.date);
        const dom2 = date2.getDate();

        const amountDiff = Math.abs(t1.amount - t2.amount) / t1.amount;
        const domDiff = Math.abs(dom1 - dom2);

        // Within 2% amount and 2 days of month
        if (amountDiff <= 0.02 && (domDiff <= 2 || domDiff >= 28)) {
          matchCount++;
        }
      }

      if (matchCount >= 3) {
        flags.push({
          flag_type: 'SALARY_MASQUERADE',
          severity: 'medium',
          details: `Recurring deposit pattern detected from same source (${key}) with amount ₹${t1.amount.toFixed(2)}. Possible manufactured salary deposit.`,
          penalty_points: 15,
        });
        break; // Trigger once per source group
      }
    }
  }

  // Check 3: Synthetic / Duplicate Transactions
  // > 5 identical transactions (amount + description) within 48 hours
  const duplicateGroups: Record<string, NormalizedTransaction[]> = {};
  transactions.forEach(tx => {
    const key = `${tx.amount}_${tx.description}`;
    if (!duplicateGroups[key]) duplicateGroups[key] = [];
    duplicateGroups[key].push(tx);
  });

  for (const [key, group] of Object.entries(duplicateGroups)) {
    if (group.length <= 5) continue;

    // Check time gap
    group.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    for (let i = 0; i < group.length - 5; i++) {
      const t1 = new Date(group[i].date).getTime();
      const t5 = new Date(group[i + 5].date).getTime();
      const diffHrs = (t5 - t1) / (1000 * 60 * 60);
      
      if (diffHrs <= 48) {
        flags.push({
          flag_type: 'DUPLICATE_TRANSACTION_SPAM',
          severity: 'low',
          details: `Spam pattern of ${group.length} identical transactions of ₹${group[0].amount} detected within 48 hours.`,
          penalty_points: 10,
        });
        break;
      }
    }
  }

  // Check 4: Circular Transfers (Looping funds)
  // Matching debit and credit on same day with same amount, repeating multiple times
  let circularCount = 0;
  
  // Group credits by date
  const creditsByDate: Record<string, number[]> = {};
  credits.forEach(c => {
    if (!creditsByDate[c.date]) creditsByDate[c.date] = [];
    creditsByDate[c.date].push(c.amount);
  });

  debits.forEach(d => {
    const dayCredits = creditsByDate[d.date];
    if (dayCredits) {
      const matchIdx = dayCredits.findIndex(amt => Math.abs(amt - d.amount) < 0.01);
      if (matchIdx !== -1) {
        circularCount++;
        dayCredits.splice(matchIdx, 1); // remove match
      }
    }
  });

  if (circularCount >= 4) {
    flags.push({
      flag_type: 'CIRCULAR_LOOPING',
      severity: 'medium',
      details: `${circularCount} instances of same-day deposit/payment matching pairs detected. Indicates potential transaction volume inflation.`,
      penalty_points: 20,
    });
  }

  // Check 5: Balance Chain Continuity
  const balanceFlag = checkBalanceChainContinuity(transactions);
  if (balanceFlag) {
    flags.push(balanceFlag);
  }

  return flags;
}

function checkBalanceChainContinuity(transactions: NormalizedTransaction[]): FraudFlagResult | null {
  let prevBalance: number | null = null;

  for (let i = 0; i < transactions.length; i++) {
    const tx = transactions[i];
    
    if (tx.balance === null || tx.balance === undefined) {
      continue;
    }

    if (prevBalance !== null) {
      const expected = prevBalance + (tx.type === 'credit' ? tx.amount : -tx.amount);
      const diff = Math.abs(expected - tx.balance);
      if (diff > 0.01) {
        return {
          flag_type: 'BALANCE_CHAIN_BROKEN',
          severity: 'high',
          details: `Running balance mismatch at transaction [${i}] on ${tx.date}. Expected: ₹${expected.toFixed(2)}, Found: ₹${tx.balance.toFixed(2)}.`,
          penalty_points: 25,
        };
      }
    }

    prevBalance = tx.balance;
  }

  return null;
}
