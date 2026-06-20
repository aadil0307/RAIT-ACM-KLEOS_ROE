'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface QueueItem {
  id: string;
  userId: string;
  sharedFields: {
    name?: string;
    phone?: string;
    platforms?: string[];
  };
  shareToken: string;
  scoreSnapshot: number;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
  userName: string;
}

export default function InstitutionDashboard() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchToken, setSearchToken] = useState('');
  const [instName, setInstName] = useState('');
  const [instType, setInstType] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('inst_token');
    if (!token) {
      router.push('/institution/login');
      return;
    }

    setInstName(localStorage.getItem('inst_name') || 'Audit Node');
    setInstType(localStorage.getItem('inst_type') || 'bank');

    fetchQueue(token);
  }, []);

  const fetchQueue = async (token: string) => {
    try {
      const response = await fetch('/api/institution/queue', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to fetch queue');
      }
      setQueue(data.queue);
    } catch (err: any) {
      setError(err.message || 'Error loading dashboard');
      if (err.message.includes('Unauthorized') || err.message.includes('expired')) {
        localStorage.removeItem('inst_token');
        router.push('/institution/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchToken.trim()) return;
    router.push(`/institution/shares/${searchToken.trim().toUpperCase()}`);
  };

  const handleLogout = () => {
    localStorage.removeItem('inst_token');
    localStorage.removeItem('inst_name');
    localStorage.removeItem('inst_type');
    router.push('/institution/login');
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-audit-bg text-audit-text flex items-center justify-center font-mono text-xs">
        RETRIEVING QUEUE DATA...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-audit-bg text-audit-text p-8 font-mono">
      <header className="border-b-2 border-paper-line pb-6 mb-8 flex justify-between items-start">
        <div>
          <span className="text-xs uppercase tracking-widest text-paper-line">[ REPUTE // PORT_8080 // ONLINE ]</span>
          <h1 className="text-2xl font-bold uppercase text-paper-raised mt-1">
            {instName} <span className="text-xs text-verified-green font-normal">({instType.toUpperCase()} NODE)</span>
          </h1>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => fetchQueue(localStorage.getItem('inst_token')!)}
            className="border border-paper-line px-3 py-1.5 text-xs hover:bg-paper-line/10 uppercase"
          >
            REFRESH
          </button>
          <button 
            onClick={handleLogout}
            className="border border-stamp-red text-stamp-red px-3 py-1.5 text-xs hover:bg-stamp-red/10 uppercase"
          >
            DISCONNECT
          </button>
        </div>
      </header>

      {/* Manual verification box */}
      <section className="mb-8 border border-paper-line/30 p-6 max-w-xl">
        <h2 className="text-xs uppercase font-bold tracking-wider text-paper-line mb-3">MANUAL TOKEN SEARCH</h2>
        <form onSubmit={handleVerifyTokenSubmit} className="flex gap-4">
          <input
            type="text"
            placeholder="INPUT 8-CHAR SHARE TOKEN (E.G. A1B2C3D4)"
            value={searchToken}
            onChange={(e) => setSearchToken(e.target.value)}
            className="flex-1 bg-transparent border border-paper-line py-2 px-3 focus:outline-none focus:border-paper-raised text-paper-raised text-xs uppercase"
          />
          <button
            type="submit"
            className="bg-paper-raised text-audit-bg font-bold px-6 py-2 text-xs uppercase hover:bg-paper-line transition-colors"
          >
            VERIFY PROOF
          </button>
        </form>
      </section>

      {error && (
        <div className="bg-stamp-red/10 border border-stamp-red text-stamp-red p-3 mb-6 text-xs uppercase">
          SYSTEM_ALERT: {error}
        </div>
      )}

      {/* Verification queue */}
      <section className="border border-paper-line/30 rounded-xs overflow-hidden">
        <div className="bg-paper-line/5 px-6 py-4 border-b border-paper-line/30">
          <h2 className="text-sm font-bold uppercase tracking-wider text-paper-raised">INCOMING APPLICANT VERIFICATION QUEUE</h2>
        </div>

        {queue.length === 0 ? (
          <div className="p-12 text-center text-paper-line text-xs uppercase">
            No active shared profiles in queue.
          </div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-paper-line/30 text-paper-line bg-paper-line/5 uppercase">
                <th className="py-4 px-6 font-bold">SHARE TOKEN</th>
                <th className="py-4 px-6 font-bold">APPLICANT</th>
                <th className="py-4 px-6 font-bold">PLATFORMS</th>
                <th className="py-4 px-6 font-bold text-center">TRUST SCORE</th>
                <th className="py-4 px-6 font-bold text-center">STATUS</th>
                <th className="py-4 px-6 font-bold text-right">SUBMITTED</th>
                <th className="py-4 px-6 font-bold text-center">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((item) => (
                <tr 
                  key={item.id} 
                  className="border-b border-paper-line/20 hover:bg-paper-line/5 transition-colors cursor-pointer"
                  onClick={() => router.push(`/institution/shares/${item.shareToken}`)}
                >
                  <td className="py-4 px-6 font-bold text-paper-raised font-mono">{item.shareToken}</td>
                  <td className="py-4 px-6 text-paper-raised font-sans font-medium">{item.userName}</td>
                  <td className="py-4 px-6 text-paper-line">
                    {item.sharedFields.platforms && item.sharedFields.platforms.length > 0 
                      ? item.sharedFields.platforms.join(', ')
                      : 'None'}
                  </td>
                  <td className="py-4 px-6 text-center font-bold text-lg font-mono">
                    <span className={
                      item.scoreSnapshot >= 75 ? 'text-verified-green' : 
                      item.scoreSnapshot >= 50 ? 'text-warn-amber' : 
                      'text-stamp-red'
                    }>
                      {item.scoreSnapshot}/100
                    </span>
                  </td>
                  <td className="py-4 px-6 text-center uppercase">
                    <span className={`px-2 py-0.5 text-[10px] font-bold ${
                      item.status === 'approved' ? 'bg-verified-green/10 text-verified-green border border-verified-green/30' :
                      item.status === 'declined' ? 'bg-stamp-red/10 text-stamp-red border border-stamp-red/30' :
                      'bg-paper-line/10 text-paper-line border border-paper-line/30'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right text-paper-line font-mono">
                    {new Date(item.createdAt).toLocaleString()}
                  </td>
                  <td className="py-4 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                    <Link 
                      href={`/institution/shares/${item.shareToken}`}
                      className="text-paper-raised underline hover:text-paper-line font-bold"
                    >
                      OPEN AUDIT
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
