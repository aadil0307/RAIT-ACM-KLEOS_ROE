'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function InstitutionLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/institution/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Login failed');
      }

      // Store token in localStorage
      localStorage.setItem('inst_token', data.token);
      localStorage.setItem('inst_name', data.institution.name);
      localStorage.setItem('inst_type', data.institution.type);

      router.push('/institution');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-audit-bg text-audit-text flex flex-col items-center justify-center p-4 font-mono">
      <div className="w-full max-w-md border-2 border-paper-line p-8 rounded-xs relative">
        {/* Terminal Header */}
        <div className="flex justify-between items-center border-b border-paper-line pb-4 mb-6">
          <span className="text-xs uppercase tracking-widest text-paper-line">[ REPUTE // AUDIT_LOGIN ]</span>
          <span className="text-xs text-stamp-red">SECURE NODE</span>
        </div>

        <h1 className="text-2xl font-bold mb-2 uppercase text-paper-raised">REPUTE AUDIT TERMINAL</h1>
        <p className="text-xs text-paper-line mb-8">Access node for verifying gig-worker ledger proofs.</p>

        {error && (
          <div className="bg-stamp-red/10 border border-stamp-red text-stamp-red p-3 mb-6 text-xs uppercase">
            ERROR: {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs uppercase tracking-wider text-paper-line mb-2">EMAIL ADDRESS</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent border-b border-paper-line py-2 px-1 focus:outline-none focus:border-paper-raised text-paper-raised text-sm"
              placeholder="inst@repute.demo"
              required
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-paper-line mb-2">PASSKEY</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-transparent border-b border-paper-line py-2 px-1 focus:outline-none focus:border-paper-raised text-paper-raised text-sm"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full border-2 border-paper-raised py-3 text-xs uppercase font-bold tracking-wider hover:bg-paper-raised hover:text-audit-bg transition-colors disabled:opacity-50"
          >
            {loading ? 'AUTHENTICATING...' : 'ESTABLISH SESSION'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <span className="text-[10px] text-paper-line">DEMO CREDENTIALS: bank@repute.demo / demo1234</span>
        </div>
      </div>
    </main>
  );
}
