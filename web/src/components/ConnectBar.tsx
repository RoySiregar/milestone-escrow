'use client';

import * as React from 'react';
import { useAccount, useConnect, useConnectors, useDisconnect, useSwitchChain } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { shortAddr } from '@/lib/escrow';

export function ConnectBar() {
  const [open, setOpen] = React.useState(false);
  const { address, isConnected, chain } = useAccount();
  const connectors = useConnectors();
  const { connect, isPending, error, reset } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const wrongChain = isConnected && chain?.id !== baseSepolia.id;

  return (
    <div className="flex items-center gap-2">
      {wrongChain && (
        <button
          type="button"
          onClick={() => switchChain({ chainId: baseSepolia.id })}
          disabled={isSwitching}
          className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/20 disabled:opacity-60 cursor-pointer"
        >
          {isSwitching ? 'Switching…' : 'Switch to Base Sepolia'}
        </button>
      )}

      {!isConnected ? (
        <button
          type="button"
          onClick={() => {
            reset();
            setOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs sm:text-sm transition shadow-[0_0_24px_-6px_rgba(251,191,36,0.7)] cursor-pointer"
        >
          Connect Wallet
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={() => address && navigator.clipboard?.writeText(address)}
            title="Copy address"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 font-mono text-xs text-amber-300 cursor-pointer"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {shortAddr(address)}
          </button>
          <button
            type="button"
            onClick={() => disconnect()}
            className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 hover:text-rose-300 border border-zinc-800 text-zinc-400 text-xs transition cursor-pointer"
          >
            Disconnect
          </button>
        </>
      )}

      {open && !isConnected && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="connect-title"
            className="w-full max-w-md rounded-2xl bg-zinc-950 border border-zinc-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 id="connect-title" className="text-base font-bold text-white">
                Select Wallet
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close dialog"
                className="text-xs font-mono text-zinc-400 hover:text-white cursor-pointer"
              >
                ESC
              </button>
            </div>

            {connectors.length === 0 ? (
              <p className="text-xs text-zinc-400">
                No injected wallet detected. Install MetaMask or Rabby, then refresh.
              </p>
            ) : (
              <div className="space-y-2">
                {connectors.map((connector) => (
                  <button
                    key={connector.uid}
                    type="button"
                    disabled={isPending}
                    onClick={() => connect({ connector }, { onSuccess: () => setOpen(false) })}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 disabled:opacity-60 text-left cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-white">{connector.name}</span>
                    <span className="text-xs font-mono text-amber-400">
                      {isPending ? 'Connecting…' : 'Connect →'}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {error && <p className="text-xs text-rose-400 break-words">{error.message}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
