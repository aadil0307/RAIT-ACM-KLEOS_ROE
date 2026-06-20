import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen bg-paper text-ink flex flex-col items-center justify-center p-8 font-sans">
      <div className="w-full max-w-2xl border-2 border-paper-line p-10 bg-paper-raised rounded-xs">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-paper-line pb-6 mb-8 font-mono">
          <span className="text-sm font-bold tracking-widest text-ink">[ REPUTE // MAIN_GATE ]</span>
          <span className="text-xs text-stamp-red font-bold">VERIFICATION PROTOCOLS ACTIVE</span>
        </div>

        <h1 className="text-4xl font-mono font-bold uppercase tracking-tight text-ink mb-4">REPUTE TRUST NETWORK</h1>
        
        <p className="text-sm leading-relaxed mb-6">
          Repute is an immutable, provable gig worker trust profile system. It parses standard bank statement transaction ledgers, detects gig economy payouts (via regex signatures and LLM models), checks for banking fraud vectors, and generates a portable, cryptographically signed trust score for application review.
        </p>

        <div className="bg-ink/5 border border-paper-line/50 p-6 mb-8 space-y-4">
          <h2 className="text-xs uppercase font-mono font-bold text-ink-soft">System Diagnostics & Access Points</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link 
              href="/institution/login" 
              className="border-2 border-ink py-3 text-center text-xs font-mono font-bold uppercase hover:bg-ink hover:text-paper transition-colors"
            >
              Access Audit Terminal
            </Link>
            <a 
              href="/api/init" 
              className="border-2 border-stamp-red py-3 text-center text-xs font-mono font-bold uppercase text-stamp-red hover:bg-stamp-red hover:text-paper transition-colors"
            >
              Initialize Node Database
            </a>
          </div>
        </div>

        <div className="font-mono text-[10px] text-ink-soft text-center border-t border-paper-line/30 pt-6">
          <span>PORT 3000 • NODE ID: RP-LEDGER-0X9F3A • VERIFIED DEPLOY</span>
        </div>
      </div>
    </main>
  );
}
