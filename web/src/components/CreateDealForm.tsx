'use client';

import * as React from 'react';
import { isAddress, parseEther, type Address } from 'viem';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { useQueryClient } from '@tanstack/react-query';
import { escrowAbi, escrowAddress, formatEth } from '@/lib/escrow';

export function CreateDealForm() {
  const { isConnected } = useAccount();
  const qc = useQueryClient();
  const [contractor, setContractor] = React.useState('');
  const [arbiter, setArbiter] = React.useState('');
  const [amounts, setAmounts] = React.useState<string[]>(['0.01', '0.02']);

  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });

  React.useEffect(() => {
    if (receipt.isSuccess) qc.invalidateQueries();
  }, [receipt.isSuccess, qc]);

  const parsed = amounts.map((a) => {
    try {
      const v = parseEther(a.trim() === '' ? '0' : a.trim());
      return v > 0n ? v : null;
    } catch {
      return null;
    }
  });
  const allParsed = parsed.every((v): v is bigint => v !== null);
  const total = parsed.reduce<bigint>((acc, v) => acc + (v ?? 0n), 0n);
  const partiesValid =
    isAddress(contractor) &&
    isAddress(arbiter) &&
    contractor.toLowerCase() !== arbiter.toLowerCase();
  const busy = isPending || receipt.isLoading;
  const canSubmit = isConnected && Boolean(escrowAddress) && partiesValid && allParsed && !busy;

  const updateAmount = (i: number, v: string) =>
    setAmounts((prev) => prev.map((x, idx) => (idx === i ? v : x)));
  const addMilestone = () =>
    setAmounts((prev) => (prev.length >= 12 ? prev : [...prev, '']));
  const removeMilestone = (i: number) =>
    setAmounts((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)));

  const submit = () => {
    if (!canSubmit || !escrowAddress) return;
    reset();
    writeContract({
      address: escrowAddress,
      abi: escrowAbi,
      functionName: 'createDeal',
      args: [contractor as Address, arbiter as Address, parsed as bigint[]],
    });
  };

  if (!escrowAddress) {
    return (
      <div className="rounded-2xl bg-amber-950/30 border border-amber-500/40 p-5 text-sm text-amber-200 leading-relaxed">
        Set <code className="font-mono text-amber-300">NEXT_PUBLIC_ESCROW_ADDRESS</code> in{' '}
        <code className="font-mono">.env.local</code> to enable the app.
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800 p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-widest text-white">Create Deal</h2>
        <span className="text-[10px] font-mono text-zinc-500">ESCROW · ETH</span>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] font-mono uppercase text-zinc-500">Contractor address</span>
        <input
          value={contractor}
          onChange={(e) => setContractor(e.target.value)}
          placeholder="0x..."
          className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-3 py-2.5 font-mono text-xs"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-[11px] font-mono uppercase text-zinc-500">Arbiter address</span>
        <input
          value={arbiter}
          onChange={(e) => setArbiter(e.target.value)}
          placeholder="0x..."
          className="w-full rounded-xl bg-zinc-900 border border-zinc-800 focus:border-amber-400/60 focus:outline-none px-3 py-2.5 font-mono text-xs"
        />
      </label>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase text-zinc-500">Milestones (ETH)</span>
          <button
            type="button"
            onClick={addMilestone}
            className="text-[11px] font-mono text-amber-300 hover:text-amber-200 cursor-pointer"
          >
            + Add
          </button>
        </div>

        {amounts.map((value, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-zinc-500 w-6">#{i + 1}</span>
            <input
              value={value}
              onChange={(e) => updateAmount(i, e.target.value)}
              inputMode="decimal"
              placeholder="0.01"
              className={`flex-1 rounded-lg bg-zinc-900 border px-3 py-2 font-mono text-xs focus:outline-none ${
                parsed[i] === null ? 'border-rose-500/50' : 'border-zinc-800'
              }`}
            />
            <button
              type="button"
              onClick={() => removeMilestone(i)}
              disabled={amounts.length <= 1}
              aria-label={`Remove milestone ${i + 1}`}
              className="px-2 py-2 text-zinc-500 hover:text-rose-300 disabled:opacity-30 cursor-pointer"
            >
              ×
            </button>
          </div>
        ))}

        <p className="text-right text-[11px] font-mono text-zinc-400">
          Total: <span className="text-amber-300">{formatEth(total)} ETH</span>
        </p>
      </div>

      <button
        type="button"
        onClick={submit}
        disabled={!canSubmit}
        className="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition bg-amber-400 hover:bg-amber-300 text-zinc-950 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        {isPending ? 'Confirm in wallet…' : receipt.isLoading ? 'Mining…' : 'Create deal'}
      </button>

      {!isConnected && (
        <p className="text-[11px] text-zinc-500">Connect a wallet on Base Sepolia to create a deal.</p>
      )}
      {error && <p className="text-[11px] text-rose-400 break-words">{error.message}</p>}
      {receipt.isSuccess && <p className="text-[11px] text-emerald-400">Deal created ✅</p>}
    </div>
  );
}
