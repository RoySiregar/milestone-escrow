'use client';

import * as React from 'react';
import { useReadContract, useReadContracts } from 'wagmi';
import { escrowAbi, escrowAddress, toDeal, type Deal } from '@/lib/escrow';
import { DealCard } from './DealCard';

export function DealsList() {
  const countQuery = useReadContract({
    address: escrowAddress,
    abi: escrowAbi,
    functionName: 'dealCount',
    query: { enabled: Boolean(escrowAddress) },
  });

  const count = countQuery.data ? Number(countQuery.data) : 0;

  const ids = React.useMemo(() => {
    const arr: bigint[] = [];
    const start = Math.max(1, count - 19); // show the latest 20
    for (let i = count; i >= start; i--) arr.push(BigInt(i));
    return arr;
  }, [count]);

  const dealsQuery = useReadContracts({
    contracts: escrowAddress
      ? ids.map((id) => ({
          address: escrowAddress,
          abi: escrowAbi,
          functionName: 'getDeal' as const,
          args: [id] as const,
        }))
      : [],
    query: { enabled: Boolean(escrowAddress) && ids.length > 0 },
  });

  const deals = React.useMemo(() => {
    return (dealsQuery.data ?? [])
      .map((r, i) => toDeal(ids[i], r && r.status === 'success' ? r.result : null))
      .filter((d): d is Deal => Boolean(d));
  }, [dealsQuery.data, ids]);

  if (!escrowAddress) {
    return (
      <div className="rounded-2xl bg-zinc-950/70 border border-dashed border-zinc-800 px-6 py-10 text-center text-sm text-zinc-400">
        Contract not configured. Set <code className="font-mono text-amber-300">NEXT_PUBLIC_ESCROW_ADDRESS</code>.
      </div>
    );
  }

  if (countQuery.isLoading) {
    return <p className="text-xs font-mono text-zinc-500">Loading deals…</p>;
  }

  if (count === 0) {
    return (
      <div className="rounded-2xl bg-zinc-950/70 border border-dashed border-zinc-800 px-6 py-10 text-center space-y-1">
        <p className="font-mono text-xs uppercase tracking-widest text-amber-400/80">[ NO DEALS YET ]</p>
        <p className="text-xs text-zinc-400">Create the first deal using the form.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {deals.length === 0 && dealsQuery.isLoading ? (
        <p className="text-xs font-mono text-zinc-500">Loading deals…</p>
      ) : (
        deals.map((d) => <DealCard key={d.id.toString()} deal={d} />)
      )}
    </div>
  );
}
