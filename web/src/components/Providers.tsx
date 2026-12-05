'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { config } from '@/lib/wagmi';

const queryClient = new QueryClient();

const emptySubscribe = () => () => {};
function useMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function BootSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#07090d] text-zinc-400">
      <div className="text-center space-y-3">
        <div className="mx-auto h-10 w-10 rounded-xl border border-amber-400/30 bg-amber-400/10 flex items-center justify-center font-mono text-xs text-amber-300">
          ⧫
        </div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-amber-400/70 animate-pulse">
          Initializing escrow…
        </p>
      </div>
    </div>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const mounted = useMounted();
  if (!mounted) return <BootSkeleton />;
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
