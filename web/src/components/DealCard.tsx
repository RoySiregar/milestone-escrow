'use client';

import * as React from 'react';
import {
  useAccount,
  useReadContracts,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi';
import { useQueryClient } from '@tanstack/react-query';
import {
  escrowAbi,
  escrowAddress,
  type Deal,
  toMilestone,
  statusMeta,
  shortAddr,
  formatEth,
  sameAddr,
} from '@/lib/escrow';

export function DealCard({ deal }: { deal: Deal }) {
  const { address } = useAccount();
  const qc = useQueryClient();

  const isClient = sameAddr(address, deal.client);
  const isContractor = sameAddr(address, deal.contractor);
  const isArbiter = sameAddr(address, deal.arbiter);

  const count = Number(deal.milestoneCount);
  const indices = React.useMemo(
    () => Array.from({ length: Math.min(count, 32) }, (_, i) => i),
    [count]
  );

  const { data: msData } = useReadContracts({
    contracts: escrowAddress
      ? indices.map((i) => ({
          address: escrowAddress,
          abi: escrowAbi,
          functionName: 'getMilestone' as const,
          args: [deal.id, BigInt(i)] as const,
        }))
      : [],
    query: { enabled: Boolean(escrowAddress) && indices.length > 0 },
  });

  const milestones = React.useMemo(
    () =>
      indices.map((i) => {
        const r = msData?.[i];
        return toMilestone(r && r.status === 'success' ? r.result : null);
      }),
    [indices, msData]
  );

  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash });

  React.useEffect(() => {
    if (receipt.isSuccess) qc.invalidateQueries();
  }, [receipt.isSuccess, qc]);

  const busy = isPending || receipt.isLoading;
  const status = statusMeta(deal.status);
  const active = deal.status === 0;

  const canApprove = (isClient || isArbiter) && active && deal.funded;
  const prevReleased = (index: number) => milestones.slice(0, index).every((m) => m?.released);

  const fund = () => {
    if (!escrowAddress) return;
    reset();
    writeContract({
      address: escrowAddress,
      abi: escrowAbi,
      functionName: 'fundDeal',
      args: [deal.id],
      value: deal.totalAmount,
    });
  };
  const approve = (index: number) => {
    if (!escrowAddress) return;
    reset();
    writeContract({
      address: escrowAddress,
      abi: escrowAbi,
      functionName: 'approveMilestone',
      args: [deal.id, BigInt(index)],
    });
  };
  const dispute = () => {
    if (!escrowAddress) return;
    reset();
    writeContract({ address: escrowAddress, abi: escrowAbi, functionName: 'dispute', args: [deal.id] });
  };
  const refund = () => {
    if (!escrowAddress) return;
    reset();
    writeContract({ address: escrowAddress, abi: escrowAbi, functionName: 'refund', args: [deal.id] });
  };

  const txError = error ?? receipt.error;

  return (
    <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono text-zinc-500">DEAL #{deal.id.toString()}</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${status.pill}`}>
            {status.label}
          </span>
          {deal.funded && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
              Funded
            </span>
          )}
        </div>
        <span className="text-xs font-mono text-amber-300">
          {formatEth(deal.releasedAmount)} / {formatEth(deal.totalAmount)} ETH
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
        <div className="rounded-lg bg-zinc-900/70 border border-zinc-800 px-2.5 py-1.5">
          <span className="text-zinc-500">client </span>
          <span className={isClient ? 'text-amber-300' : 'text-zinc-300'}>
            {shortAddr(deal.client)}
            {isClient ? ' (you)' : ''}
          </span>
        </div>
        <div className="rounded-lg bg-zinc-900/70 border border-zinc-800 px-2.5 py-1.5">
          <span className="text-zinc-500">contractor </span>
          <span className={isContractor ? 'text-amber-300' : 'text-zinc-300'}>
            {shortAddr(deal.contractor)}
            {isContractor ? ' (you)' : ''}
          </span>
        </div>
        <div className="rounded-lg bg-zinc-900/70 border border-zinc-800 px-2.5 py-1.5">
          <span className="text-zinc-500">arbiter </span>
          <span className={isArbiter ? 'text-amber-300' : 'text-zinc-300'}>
            {shortAddr(deal.arbiter)}
            {isArbiter ? ' (you)' : ''}
          </span>
        </div>
      </div>

      <ul className="space-y-2">
        {indices.map((i) => {
          const m = milestones[i];
          const canApproveThis =
            canApprove && Boolean(m) && !m?.released && prevReleased(i) && !busy;
          return (
            <li
              key={i}
              className="flex items-center justify-between gap-2 rounded-xl bg-zinc-900/60 border border-zinc-800 px-3 py-2"
            >
              <span className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-zinc-500">#{i + 1}</span>
                <span className="text-xs font-mono text-zinc-200">
                  {m ? `${formatEth(m.amount)} ETH` : '…'}
                </span>
                {m?.released && <span className="text-[10px] font-mono text-emerald-400">released</span>}
              </span>
              <button
                type="button"
                onClick={() => approve(i)}
                disabled={!canApproveThis}
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                Approve
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap gap-2 pt-1">
        {isClient && active && !deal.funded && (
          <button
            type="button"
            onClick={fund}
            disabled={busy}
            className="px-3 py-2 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-zinc-950 disabled:opacity-50 cursor-pointer"
          >
            Fund {formatEth(deal.totalAmount)} ETH
          </button>
        )}
        {(isClient || isContractor) && active && deal.funded && (
          <button
            type="button"
            onClick={dispute}
            disabled={busy}
            className="px-3 py-2 rounded-lg text-xs font-semibold border border-amber-500/50 text-amber-300 hover:bg-amber-500/10 disabled:opacity-50 cursor-pointer"
          >
            Dispute
          </button>
        )}
        {isArbiter && deal.status === 2 && (
          <button
            type="button"
            onClick={refund}
            disabled={busy}
            className="px-3 py-2 rounded-lg text-xs font-semibold border border-rose-500/50 text-rose-300 hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
          >
            Refund remaining
          </button>
        )}
      </div>

      {(isPending || receipt.isLoading || receipt.isSuccess || txError) && (
        <p className="text-[11px] font-mono">
          {isPending && <span className="text-amber-300">Confirm in wallet…</span>}
          {receipt.isLoading && <span className="text-cyan-300">Mining…</span>}
          {receipt.isSuccess && <span className="text-emerald-400">Confirmed ✅</span>}
          {txError && <span className="text-rose-400 break-words">{txError.message}</span>}
        </p>
      )}
    </div>
  );
}
