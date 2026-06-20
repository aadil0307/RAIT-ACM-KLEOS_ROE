import { EconomicSignals } from './signals';
import { FraudFlagResult } from './fraud-detector';

export interface ScoreFactor {
  impact: 'positive' | 'negative' | 'neutral';
  points: number;
  label: string;
  details: string;
}

export interface ScoreResult {
  score: number;
  factors: ScoreFactor[];
}

export function computeTrustScore(
  signals: EconomicSignals,
  fraudFlags: FraudFlagResult[]
): ScoreResult {
  // 1. Convert tenure to 0-100 score
  let tenureSub = 20;
  if (signals.tenure_months > 12) tenureSub = 100;
  else if (signals.tenure_months >= 6) tenureSub = 80;
  else if (signals.tenure_months >= 3) tenureSub = 50;

  // 2. Convert sources to 0-100 score
  let sourcesSub = 0;
  if (signals.income_sources >= 3) sourcesSub = 100;
  else if (signals.income_sources === 2) sourcesSub = 85;
  else if (signals.income_sources === 1) sourcesSub = 60;

  // 3. Convert growth to 0-100 score
  let growthSub = 80; // flat
  if (signals.growth_trend === 'positive') growthSub = 100;
  else if (signals.growth_trend === 'negative') growthSub = 40;

  // Weighted sum
  // base_score = tenure*0.20 + stability*0.25 + consistency*0.25 + sources*0.15 + growth*0.15
  const tenurePart = tenureSub * 0.20;
  const stabilityPart = signals.income_stability * 0.25;
  const consistencyPart = signals.consistency_score * 0.25;
  const sourcesPart = sourcesSub * 0.15;
  const growthPart = growthSub * 0.15;

  // Total fraud penalties
  const fraudPenalties = fraudFlags.reduce((sum, f) => sum + f.penalty_points, 0);

  const baseScore = Math.round(tenurePart + stabilityPart + consistencyPart + sourcesPart + growthPart);
  
  const finalScore = Math.max(0, Math.min(100, baseScore - fraudPenalties));

  // Build explainability factors
  const factors: ScoreFactor[] = [];

  // Positive/neutral components
  if (signals.consistency_score >= 80) {
    factors.push({
      impact: 'positive',
      points: Math.round(consistencyPart),
      label: 'Consistent Payouts',
      details: `Your platform earnings are highly regular (${signals.consistency_score}% active weeks).`
    });
  } else if (signals.consistency_score < 50 && signals.consistency_score > 0) {
    factors.push({
      impact: 'negative',
      points: -Math.round(25 - consistencyPart),
      label: 'Irregular Work Patterns',
      details: `Payout consistency is low (${signals.consistency_score}%). Regularity improves score.`
    });
  }

  if (signals.income_stability >= 75) {
    factors.push({
      impact: 'positive',
      points: Math.round(stabilityPart),
      label: 'Stable Income Level',
      details: `Your monthly earnings show low volatility (Stability: ${signals.income_stability}%).`
    });
  } else if (signals.income_stability < 40 && signals.income_stability > 0) {
    factors.push({
      impact: 'negative',
      points: -Math.round(25 - stabilityPart),
      label: 'Volatile Earnings',
      details: `Large fluctuations in monthly earnings are lowering stability score.`
    });
  }

  if (signals.tenure_months >= 6) {
    factors.push({
      impact: 'positive',
      points: Math.round(tenurePart),
      label: 'Verified History Length',
      details: `History covers ${signals.tenure_months} months, demonstrating continuous active gig status.`
    });
  }

  if (signals.income_sources >= 2) {
    factors.push({
      impact: 'positive',
      points: Math.round(sourcesPart),
      label: 'Multi-Platform Earnings',
      details: `Earning from ${signals.income_sources} active platform accounts improves economic resilience.`
    });
  }

  if (signals.growth_trend === 'positive') {
    factors.push({
      impact: 'positive',
      points: Math.round(growthPart),
      label: 'Positive Income Trend',
      details: `Your overall payout trajectory is upward QoQ.`
    });
  } else if (signals.growth_trend === 'negative') {
    factors.push({
      impact: 'negative',
      points: -Math.round(15 - growthPart),
      label: 'Declining Revenue',
      details: `Your quarterly payout totals show a downward trend.`
    });
  }

  // Fraud flag factors
  fraudFlags.forEach(flag => {
    factors.push({
      impact: flag.severity === 'high' ? 'negative' : 'neutral',
      points: -flag.penalty_points,
      label: `ALERT: ${flag.flag_type.replace(/_/g, ' ')}`,
      details: flag.details,
    });
  });

  return {
    score: finalScore,
    factors,
  };
}
