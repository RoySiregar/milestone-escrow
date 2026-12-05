import { ConnectBar } from '@/components/ConnectBar';
import { CreateDealForm } from '@/components/CreateDealForm';
import { DealsList } from '@/components/DealsList';
import { escrowAddress, shortAddr } from '@/lib/escrow';

export default function Home() {
  const explorer = escrowAddress
    ? `https://sepolia.basescan.org/address/${escrowAddress}`
    : undefined;

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden">
      {/* Ambient grid + glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:32px_32px] opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[280px] rounded-full bg-amber-500/10 blur-[110px]"
      />

      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl bg-zinc-950/85 backdrop-blur-md border border-zinc-800/90 px-5 py-4 shadow-[0_0_40px_-15px_rgba(251,191,36,0.25)]">
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-400/20 via-orange-400/10 to-zinc-900 border border-amber-400/30 flex items-center justify-center font-mono text-sm font-bold text-amber-300 shadow-inner">
              ⧫
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  MILESTONE ESCROW
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Base Sepolia
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Fund upfront · release per milestone · dispute &amp; refund via arbiter
              </p>
            </div>
          </div>
          <ConnectBar />
        </div>
      </header>

      <main className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-6 flex-1">
        <section className="space-y-6">
          <CreateDealForm />

          <div className="rounded-2xl bg-zinc-950/70 border border-zinc-800 p-5 space-y-2 text-xs text-zinc-400">
            <p className="font-mono uppercase tracking-widest text-[11px] text-amber-400/80">
              How it works
            </p>
            <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>Client creates a deal with a contractor, an arbiter, and milestone amounts.</li>
              <li>Client funds the exact total (ETH).</li>
              <li>Client or arbiter releases milestones <span className="text-zinc-300">in order</span>.</li>
              <li>If disputed, the arbiter refunds the remaining funds to the client.</li>
            </ol>
            {escrowAddress && (
              <a
                href={explorer}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block pt-1 font-mono text-amber-300 hover:text-amber-200"
              >
                Contract: {shortAddr(escrowAddress)} ↗
              </a>
            )}
            <p className="pt-1 text-[10px] text-zinc-500">
              Unaudited · Base Sepolia testnet · use a wallet like MetaMask/Rabby.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-white">Deals</h2>
            <span className="text-[10px] font-mono text-zinc-500">read via public RPC</span>
          </div>
          <DealsList />
        </section>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pb-6 pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 border-t border-zinc-900">
        <span>MILESTONE ESCROW • WEB3 PROOF OF WORK</span>
        <span>SOLIDITY • FOUNDRY • NEXT.JS • WAGMI • VIEM</span>
      </footer>
    </div>
  );
}
