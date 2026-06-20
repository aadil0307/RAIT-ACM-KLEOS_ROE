import { NormalizedTransaction } from './normalizer';

export interface EconomicSignals {
  tenure_months: number;
  income_stability: number; // 0-100
  consistency_score: number; // 0-100
  major_gaps: number;
  growth_trend: 'positive' | 'flat' | 'negative';
  income_sources: number; // number of distinct platforms
}

export function computeEconomicSignals(
  transactions: NormalizedTransaction[],
  evidenceTransactions: NormalizedTransaction[]
): EconomicSignals {
  // 1. Tenure Months
  if (transactions.length === 0) {
    return {
      tenure_months: 0,
      income_stability: 0,
      consistency_score: 0,
      major_gaps: 0,
      growth_trend: 'flat',
      income_sources: 0,
    };
  }

  transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const firstTxDate = new Date(transactions[0].date);
  const lastTxDate = new Date(transactions[transactions.length - 1].date);
  
  const diffTime = Math.abs(lastTxDate.getTime() - firstTxDate.getTime());
  const tenureMonths = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30.4)));

  // If no gig income, other signals are empty
  if (evidenceTransactions.length === 0) {
    return {
      tenure_months: tenureMonths,
      income_stability: 0,
      consistency_score: 0,
      major_gaps: 0,
      growth_trend: 'flat',
      income_sources: 0,
    };
  }

  // Group gig income by month to calculate monthly average and stability
  const monthlyIncomeMap: Record<string, number> = {};
  
  // Initialize all months in the range with 0
  let currentMonth = new Date(firstTxDate.getFullYear(), firstTxDate.getMonth(), 1);
  const endMonth = new Date(lastTxDate.getFullYear(), lastTxDate.getMonth(), 1);
  while (currentMonth <= endMonth) {
    const key = `${currentMonth.getFullYear()}-${(currentMonth.getMonth() + 1).toString().padStart(2, '0')}`;
    monthlyIncomeMap[key] = 0;
    currentMonth.setMonth(currentMonth.getMonth() + 1);
  }

  evidenceTransactions.forEach(tx => {
    const txDate = new Date(tx.date);
    const key = `${txDate.getFullYear()}-${(txDate.getMonth() + 1).toString().padStart(2, '0')}`;
    monthlyIncomeMap[key] = (monthlyIncomeMap[key] || 0) + tx.amount;
  });

  const monthlyIncomes = Object.values(monthlyIncomeMap);
  const mean = monthlyIncomes.reduce((sum, val) => sum + val, 0) / monthlyIncomes.length;

  // 2. Income Stability (inverse CoV)
  let stability = 0;
  if (mean > 0) {
    const variance = monthlyIncomes.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / monthlyIncomes.length;
    const stdDev = Math.sqrt(variance);
    const cov = stdDev / mean;
    stability = Math.max(0, Math.min(100, Math.round((1 - Math.min(cov, 1)) * 100)));
  }

  // 3. Consistency Score (percentage of active weeks/months)
  // Let's count active months where income > 1000 INR
  const activeMonths = monthlyIncomes.filter(amt => amt >= 1000).length;
  const consistencyScore = Math.max(0, Math.min(100, Math.round((activeMonths / monthlyIncomes.length) * 100)));

  // 4. Major Gaps (gaps between consecutive gig credits > 30 days)
  evidenceTransactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  let majorGaps = 0;
  for (let i = 0; i < evidenceTransactions.length - 1; i++) {
    const d1 = new Date(evidenceTransactions[i].date).getTime();
    const d2 = new Date(evidenceTransactions[i + 1].date).getTime();
    const diffDays = (d2 - d1) / (1000 * 60 * 60 * 24);
    if (diffDays > 30) {
      majorGaps++;
    }
  }

  // 5. Growth Trend (QoQ or first half vs second half monthly sum)
  let growthTrend: 'positive' | 'flat' | 'negative' = 'flat';
  if (monthlyIncomes.length >= 2) {
    const mid = Math.floor(monthlyIncomes.length / 2);
    const firstHalfSum = monthlyIncomes.slice(0, mid).reduce((s, v) => s + v, 0);
    const secondHalfSum = monthlyIncomes.slice(mid).reduce((s, v) => s + v, 0);
    const firstHalfAvg = firstHalfSum / mid;
    const secondHalfAvg = secondHalfSum / (monthlyIncomes.length - mid);
    
    const percentageChange = firstHalfAvg > 0 ? (secondHalfAvg - firstHalfAvg) / firstHalfAvg : 0;
    if (percentageChange > 0.05) {
      growthTrend = 'positive';
    } else if (percentageChange < -0.05) {
      growthTrend = 'negative';
    }
  }

  // 6. Income Sources (Distinct platforms from evidence transactions)
  // Check how many different platforms are present
  const platformSet = new Set<string>();
  evidenceTransactions.forEach(tx => {
    // If the normalizer matched a platform, it would be passed, or we check description
    // Here we will assume platform is set in the transaction payload
  });
  
  // We will count how many unique platforms were detected during parsing. Let's make it a set
  // This is passed from pipeline, we'll extract it there.

  return {
    tenure_months: tenureMonths,
    income_stability: stability,
    consistency_score: consistencyScore,
    major_gaps: majorGaps,
    growth_trend: growthTrend,
    income_sources: 0, // Will be overridden in pipeline after matching
  };
}
