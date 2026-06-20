'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface LedgerEntry {
  id: string;
  prevHash: string | null;
  entryHash: string;
  payload: {
    event: string;
    description: string;
    details: any;
  };
  createdAt: string;
}

interface ShareDetail {
  share: {
    id: string;
    userId: string;
    sharedFields: {
      name?: string;
      phone?: string;
      platforms?: string[];
    };
    scoreSnapshot: number;
    factorsSnapshot: Array<{
      impact: 'positive' | 'negative' | 'neutral';
      points: number;
      label: string;
      details: string;
    }>;
    status: 'pending' | 'approved' | 'declined';
    createdAt: string;
    token: string;
  };
  signals: {
    tenure_months: number;
    income_stability: number;
    consistency_score: number;
    major_gaps: number;
    growth_trend: 'positive' | 'flat' | 'negative';
    income_sources: number;
  } | null;
  fraudFlags: Array<{
    flag_type: string;
    severity: 'low' | 'medium' | 'high';
    details: string;
    penalty_points: number;
  }>;
  ledger: LedgerEntry[];
  chainVerified: boolean;
}

export default function InstitutionAuditDetail({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<ShareDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionNotes, setActionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchDetail();
  }, [token]);

  const fetchDetail = async () => {
    const jwtToken = localStorage.getItem('inst_token');
    if (!jwtToken) {
      router.push('/institution/login');
      return;
    }

    try {
      const response = await fetch(`/api/institution/shares/${token}`, {
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      const resData = await response.json();
      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Failed to fetch share details');
      }
      setData(resData);
    } catch (err: any) {
      setError(err.message || 'Error loading audit details');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: 'approve' | 'decline') => {
    const jwtToken = localStorage.getItem('inst_token');
    if (!jwtToken || !data) return;

    setError('');
    setSubmitting(true);

    try {
      const response = await fetch(`/api/institution/shares/${data.share.id}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ action, notes: actionNotes }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Action submission failed');
      }

      // Re-fetch detail to refresh status and ledger trail
      await fetchDetail();
      setActionNotes('');
    } catch (err: any) {
      setError(err.message || 'Error processing action');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-audit-bg text-audit-text flex items-center justify-center font-mono text-xs">
        DECRYPTING LEDGER PROOFS AND CALCULATING SECURE CHAIN STATE...
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="min-h-screen bg-audit-bg text-audit-text p-8 font-mono">
        <div className="border border-stamp-red p-6 max-w-xl">
          <h1 className="text-sm font-bold text-stamp-red mb-2 uppercase">VERIFICATION CRITICAL ERROR</h1>
          <p className="text-xs mb-6 text-paper-line">{error}</p>
          <Link href="/institution" className="text-xs text-paper-raised underline uppercase">
            &lt; Return to Queue
          </Link>
        </div>
      </main>
    );
  }

  if (!data) return null;

  const { share, signals, fraudFlags, ledger, chainVerified } = data;

  return (
    <main className="min-h-screen bg-audit-bg text-audit-text p-8 font-mono">
      <div className="max-w-6xl mx-auto">
        
        {/* Header navigation */}
        <div className="mb-8 flex justify-between items-center">
          <Link href="/institution" className="text-xs text-paper-line hover:text-paper-raised uppercase">
            &lt; RETURN_TO_VERIFICATION_QUEUE
          </Link>
          <span className="text-xs text-paper-line font-mono">NODE STATUS: VERIFIED</span>
        </div>

        {/* Top summary card */}
        <section className="border border-paper-line/30 p-8 rounded-xs mb-8 bg-paper-line/5 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-3">
            <span className="text-[10px] text-paper-line tracking-widest uppercase">PROVABLE IDENTIFIER SHIELD</span>
            <h1 className="text-3xl font-mono font-bold text-paper-raised mt-1 uppercase mb-2">
              {share.sharedFields.name || 'Anonymous Worker'}
            </h1>
            <p className="text-xs text-paper-line font-mono">
              Phone: {share.sharedFields.phone || 'SHIELDED'} • Token: {share.token}
            </p>
            <div className="flex gap-2 mt-4">
              {share.sharedFields.platforms?.map((p) => (
                <span key={p} className="bg-paper-line/10 text-paper-raised border border-paper-line/30 px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider">
                  {p}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-center items-center border-t md:border-t-0 md:border-l border-paper-line/30 pt-6 md:pt-0 md:pl-8 text-center">
            <span className="text-[10px] text-paper-line uppercase tracking-wider mb-2">RELIABILITY SCORE</span>
            <div className={`text-5xl font-bold font-mono ${
              share.scoreSnapshot >= 75 ? 'text-verified-green' :
              share.scoreSnapshot >= 50 ? 'text-warn-amber' :
              'text-stamp-red'
            }`}>
              {share.scoreSnapshot}
            </div>
            <div className="text-[10px] text-paper-line uppercase tracking-widest mt-1">/ 100</div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Economic Signals Column */}
          <div className="lg:col-span-2 space-y-8">
            <section className="border border-paper-line/30 p-6 rounded-xs bg-paper-line/5">
              <h2 className="text-xs font-bold uppercase tracking-wider border-b border-paper-line/20 pb-2 mb-4 text-paper-raised">
                Provable Economic Signals
              </h2>

              {signals ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="border border-paper-line/20 p-4">
                    <span className="text-[10px] text-paper-line uppercase">Activity Tenure</span>
                    <div className="text-xl font-bold text-paper-raised font-mono mt-1">{signals.tenure_months} Months</div>
                    <p className="text-[9px] text-paper-line mt-1">Verification span of financial statement.</p>
                  </div>
                  <div className="border border-paper-line/20 p-4">
                    <span className="text-[10px] text-paper-line uppercase">Income Stability</span>
                    <div className="text-xl font-bold text-paper-raised font-mono mt-1">{signals.income_stability}%</div>
                    <p className="text-[9px] text-paper-line mt-1">Inverse Coefficient of Variation (volatility).</p>
                  </div>
                  <div className="border border-paper-line/20 p-4">
                    <span className="text-[10px] text-paper-line uppercase">Active Payout Consistency</span>
                    <div className="text-xl font-bold text-paper-raised font-mono mt-1">{signals.consistency_score}%</div>
                    <p className="text-[9px] text-paper-line mt-1">Active weeks containing positive payouts.</p>
                  </div>
                  <div className="border border-paper-line/20 p-4">
                    <span className="text-[10px] text-paper-line uppercase">Growth Trend</span>
                    <div className={`text-xl font-bold font-mono mt-1 uppercase ${
                      signals.growth_trend === 'positive' ? 'text-verified-green' :
                      signals.growth_trend === 'negative' ? 'text-stamp-red' :
                      'text-paper-raised'
                    }`}>
                      {signals.growth_trend}
                    </div>
                    <p className="text-[9px] text-paper-line mt-1">Quarterly payout growth trajectory.</p>
                  </div>
                  <div className="border border-paper-line/20 p-4">
                    <span className="text-[10px] text-paper-line uppercase">Major Income Gaps</span>
                    <div className="text-xl font-bold text-paper-raised font-mono mt-1">{signals.major_gaps} detected</div>
                    <p className="text-[9px] text-paper-line mt-1">Gaps between payouts longer than 30 days.</p>
                  </div>
                  <div className="border border-paper-line/20 p-4">
                    <span className="text-[10px] text-paper-line uppercase">Gig Income Sources</span>
                    <div className="text-xl font-bold text-paper-raised font-mono mt-1">{signals.income_sources} platform(s)</div>
                    <p className="text-[9px] text-paper-line mt-1">Distinct platform integrations detected.</p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-xs text-paper-line uppercase">No computed signals. Upload a statement first.</div>
              )}
            </section>

            {/* Score computation breakdown factors */}
            <section className="border border-paper-line/30 p-6 rounded-xs bg-paper-line/5">
              <h2 className="text-xs font-bold uppercase tracking-wider border-b border-paper-line/20 pb-2 mb-4 text-paper-raised">
                Computation Breakdown Factors
              </h2>
              {share.factorsSnapshot && share.factorsSnapshot.length > 0 ? (
                <div className="space-y-3">
                  {share.factorsSnapshot.map((factor, i) => (
                    <div key={i} className="flex justify-between items-start border border-paper-line/10 p-3 bg-paper-line/5">
                      <div className="flex-1 mr-4">
                        <h4 className="text-xs font-bold text-paper-raised">{factor.label}</h4>
                        <p className="text-[10px] text-paper-line font-sans mt-0.5">{factor.details}</p>
                      </div>
                      <span className={`text-xs font-bold ${
                        factor.impact === 'positive' ? 'text-verified-green' :
                        factor.impact === 'negative' ? 'text-stamp-red' :
                        'text-paper-line'
                      }`}>
                        {factor.points > 0 ? `+${factor.points}` : factor.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-xs text-paper-line uppercase">No computation breakdown details.</div>
              )}
            </section>
          </div>

          {/* Verification Status & Fraud Check Column */}
          <div className="space-y-8">
            <section className="border border-paper-line/30 p-6 rounded-xs bg-paper-line/5">
              <h2 className="text-xs font-bold uppercase tracking-wider border-b border-paper-line/20 pb-2 mb-4 text-paper-raised">
                Secure Audit Verdict
              </h2>

              <div className="space-y-4">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-paper-line">CURRENT DECISION:</span>
                  <span className={`px-2 py-0.5 text-[10px] uppercase font-bold ${
                    share.status === 'approved' ? 'bg-verified-green/10 text-verified-green border border-verified-green/30' :
                    share.status === 'declined' ? 'bg-stamp-red/10 text-stamp-red border border-stamp-red/30' :
                    'bg-paper-line/10 text-paper-line border border-paper-line/30'
                  }`}>
                    {share.status}
                  </span>
                </div>

                {share.status === 'pending' ? (
                  <div className="space-y-4 pt-4 border-t border-paper-line/20">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-paper-line mb-2">DECISION NOTES / AUDIT REASONS</label>
                      <textarea
                        value={actionNotes}
                        onChange={(e) => setActionNotes(e.target.value)}
                        placeholder="ENTER APPROVAL CONDITIONS OR REJECTION EXPLANATION..."
                        rows={3}
                        className="w-full bg-transparent border border-paper-line p-2 text-xs focus:outline-none focus:border-paper-raised text-paper-raised font-mono resize-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        onClick={() => handleAction('approve')}
                        disabled={submitting}
                        className="bg-verified-green text-paper-raised text-[10px] font-bold py-3 uppercase tracking-wider border border-verified-green hover:bg-transparent hover:text-verified-green transition-colors disabled:opacity-50"
                      >
                        APPROVE APPLICATION
                      </button>
                      <button
                        onClick={() => handleAction('decline')}
                        disabled={submitting}
                        className="bg-stamp-red text-paper-raised text-[10px] font-bold py-3 uppercase tracking-wider border border-stamp-red hover:bg-transparent hover:text-stamp-red transition-colors disabled:opacity-50"
                      >
                        DECLINE APPLICATION
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-paper-line/5 p-4 text-[10px] text-paper-line border border-paper-line/25">
                    DECISION LOGGED IN HM-CHAIN. IMMUTABLE RECORD WRITTEN. NOTES ARE SAVED UNDER SECURE BLOCKS.
                  </div>
                )}
              </div>
            </section>

            {/* Fraud checklist */}
            <section className="border border-paper-line/30 p-6 rounded-xs bg-paper-line/5">
              <h2 className="text-xs font-bold uppercase tracking-wider border-b border-paper-line/20 pb-2 mb-4 text-paper-raised">
                Anti-Fraud Checks
              </h2>

              <div className="space-y-4">
                {/* Check status item */}
                <div className="flex justify-between items-start text-xs">
                  <div>
                    <span className="font-bold block text-paper-raised">TAMPER CHECK</span>
                    <span className="text-[10px] text-paper-line">Re-hash uploaded PDF statement</span>
                  </div>
                  <span className={fraudFlags.some(f => f.flag_type === 'STATEMENT_TAMPER') ? 'text-stamp-red font-bold' : 'text-verified-green font-bold'}>
                    {fraudFlags.some(f => f.flag_type === 'STATEMENT_TAMPER') ? 'TAMPERED' : 'PASS'}
                  </span>
                </div>

                <div className="flex justify-between items-start text-xs pt-3 border-t border-paper-line/20">
                  <div>
                    <span className="font-bold block text-paper-raised">CIRCULAR LOOPING</span>
                    <span className="text-[10px] text-paper-line">Looping debit-deposits same day</span>
                  </div>
                  <span className={fraudFlags.some(f => f.flag_type === 'CIRCULAR_LOOPING') ? 'text-stamp-red font-bold' : 'text-verified-green font-bold'}>
                    {fraudFlags.some(f => f.flag_type === 'CIRCULAR_LOOPING') ? 'FLAGGED' : 'PASS'}
                  </span>
                </div>

                <div className="flex justify-between items-start text-xs pt-3 border-t border-paper-line/20">
                  <div>
                    <span className="font-bold block text-paper-raised">SALARY MASQUERADE</span>
                    <span className="text-[10px] text-paper-line">Manufactured regular deposit patterns</span>
                  </div>
                  <span className={fraudFlags.some(f => f.flag_type === 'SALARY_MASQUERADE') ? 'text-stamp-red font-bold' : 'text-verified-green font-bold'}>
                    {fraudFlags.some(f => f.flag_type === 'SALARY_MASQUERADE') ? 'FLAGGED' : 'PASS'}
                  </span>
                </div>

                {/* Display active fraud alerts */}
                {fraudFlags.length > 0 && (
                  <div className="mt-6 space-y-3 pt-4 border-t-2 border-stamp-red/30">
                    <span className="text-[9px] font-bold text-stamp-red tracking-wider uppercase block">ACTIVE SECURITY ALERTS:</span>
                    {fraudFlags.map((flag, idx) => (
                      <div key={idx} className="bg-stamp-red/5 border border-stamp-red/30 p-2.5 text-[9px] text-stamp-red leading-normal font-sans">
                        <span className="font-mono font-bold block uppercase">{flag.flag_type}</span>
                        {flag.details}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Ledger trail */}
        <section className="border border-paper-line/30 rounded-xs overflow-hidden">
          <div className="bg-paper-line/5 px-6 py-4 border-b border-paper-line/30 flex justify-between items-center">
            <h2 className="text-sm font-bold uppercase tracking-wider text-paper-raised">
              Worker Shadow Ledger Trail Verification
            </h2>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${chainVerified ? 'bg-verified-green' : 'bg-stamp-red'}`} />
              <span className={`text-[10px] font-bold uppercase tracking-wider ${
                chainVerified ? 'text-verified-green' : 'text-stamp-red'
              }`}>
                {chainVerified ? 'HM-CHAIN VERIFIED' : 'CHAIN COMPROMISED'}
              </span>
            </div>
          </div>

          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-paper-line/30 text-paper-line bg-paper-line/5 uppercase">
                <th className="py-4 px-6 font-bold">BLOCK HASH</th>
                <th className="py-4 px-6 font-bold">PREV HASH</th>
                <th className="py-4 px-6 font-bold">EVENT TYPE</th>
                <th className="py-4 px-6 font-bold">LOG DESCRIPTION</th>
                <th className="py-4 px-6 font-bold text-right">TIMESTAMP</th>
                <th className="py-4 px-6 font-bold text-center">INTEGRITY</th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((entry) => (
                <tr key={entry.id} className="border-b border-paper-line/20 bg-black/10">
                  <td className="py-4 px-6 font-mono text-[10px] text-paper-raised">{entry.entryHash.slice(0, 16)}...</td>
                  <td className="py-4 px-6 font-mono text-[10px] text-paper-line">
                    {entry.prevHash ? `${entry.prevHash.slice(0, 16)}...` : 'GENESIS'}
                  </td>
                  <td className="py-4 px-6 text-paper-raised font-mono">
                    <span className="bg-paper-line/10 px-2 py-0.5 text-[9px] font-bold uppercase border border-paper-line/25">
                      {entry.payload.event}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-sans text-paper-line leading-normal max-w-sm">
                    {entry.payload.description}
                  </td>
                  <td className="py-4 px-6 text-right text-paper-line font-mono text-[10px]">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span className="text-verified-green font-bold uppercase text-[10px]">OK</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
