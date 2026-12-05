import { formatEther, isAddress, type Address } from 'viem';

// ABI mirrors contracts/src/MilestoneEscrow.sol
export const escrowAbi = [
  {
    type: 'function',
    name: 'dealCount',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'getDeal',
    stateMutability: 'view',
    inputs: [{ name: 'dealId', type: 'uint256' }],
    outputs: [
      { name: 'client', type: 'address' },
      { name: 'contractor', type: 'address' },
      { name: 'arbiter', type: 'address' },
      { name: 'totalAmount', type: 'uint256' },
      { name: 'releasedAmount', type: 'uint256' },
      { name: 'milestoneCount', type: 'uint256' },
      { name: 'funded', type: 'bool' },
      { name: 'status', type: 'uint8' },
    ],
  },
  {
    type: 'function',
    name: 'getMilestone',
    stateMutability: 'view',
    inputs: [
      { name: 'dealId', type: 'uint256' },
      { name: 'index', type: 'uint256' },
    ],
    outputs: [
      { name: 'amount', type: 'uint256' },
      { name: 'released', type: 'bool' },
    ],
  },
  {
    type: 'function',
    name: 'createDeal',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'contractor', type: 'address' },
      { name: 'arbiter', type: 'address' },
      { name: 'amounts', type: 'uint256[]' },
    ],
    outputs: [{ name: 'dealId', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'fundDeal',
    stateMutability: 'payable',
    inputs: [{ name: 'dealId', type: 'uint256' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'approveMilestone',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'dealId', type: 'uint256' },
      { name: 'index', type: 'uint256' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'dispute',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'dealId', type: 'uint256' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'refund',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'dealId', type: 'uint256' }],
    outputs: [],
  },
  // events
  {
    type: 'event',
    name: 'DealCreated',
    inputs: [
      { name: 'dealId', type: 'uint256', indexed: true },
      { name: 'client', type: 'address', indexed: true },
      { name: 'contractor', type: 'address', indexed: true },
      { name: 'arbiter', type: 'address', indexed: false },
      { name: 'totalAmount', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'Funded',
    inputs: [
      { name: 'dealId', type: 'uint256', indexed: true },
      { name: 'from', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'MilestoneReleased',
    inputs: [
      { name: 'dealId', type: 'uint256', indexed: true },
      { name: 'index', type: 'uint256', indexed: true },
      { name: 'contractor', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'Disputed',
    inputs: [
      { name: 'dealId', type: 'uint256', indexed: true },
      { name: 'by', type: 'address', indexed: true },
    ],
  },
  {
    type: 'event',
    name: 'Refunded',
    inputs: [
      { name: 'dealId', type: 'uint256', indexed: true },
      { name: 'client', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'DealCompleted',
    inputs: [
      { name: 'dealId', type: 'uint256', indexed: true },
      { name: 'releasedAmount', type: 'uint256', indexed: false },
    ],
  },
  // custom errors (for decoding reverts)
  { type: 'error', name: 'InvalidParty', inputs: [] },
  { type: 'error', name: 'InvalidMilestones', inputs: [] },
  { type: 'error', name: 'DealNotFound', inputs: [] },
  { type: 'error', name: 'NotActive', inputs: [] },
  { type: 'error', name: 'NotAuthorized', inputs: [] },
  { type: 'error', name: 'IncorrectFunding', inputs: [] },
  { type: 'error', name: 'AlreadyFunded', inputs: [] },
  { type: 'error', name: 'NotFunded', inputs: [] },
  { type: 'error', name: 'MilestoneOutOfOrder', inputs: [] },
  { type: 'error', name: 'MilestoneAlreadyReleased', inputs: [] },
  { type: 'error', name: 'RefundNotAllowed', inputs: [] },
  { type: 'error', name: 'NothingToRefund', inputs: [] },
  { type: 'error', name: 'TransferFailed', inputs: [] },
] as const;

const rawAddress = process.env.NEXT_PUBLIC_ESCROW_ADDRESS;
export const escrowAddress: Address | undefined =
  rawAddress && isAddress(rawAddress) ? (rawAddress as Address) : undefined;

export type Deal = {
  id: bigint;
  client: Address;
  contractor: Address;
  arbiter: Address;
  totalAmount: bigint;
  releasedAmount: bigint;
  milestoneCount: bigint;
  funded: boolean;
  status: number; // 0 Active, 1 Completed, 2 Disputed, 3 Refunded
};

export type Milestone = { amount: bigint; released: boolean };

function field(raw: unknown, key: string, index: number): unknown {
  if (Array.isArray(raw)) return raw[index];
  if (raw && typeof raw === 'object') return (raw as Record<string, unknown>)[key];
  return undefined;
}

export function toDeal(id: bigint, raw: unknown): Deal | null {
  const client = field(raw, 'client', 0) as Address | undefined;
  if (!client) return null;
  return {
    id,
    client,
    contractor: field(raw, 'contractor', 1) as Address,
    arbiter: field(raw, 'arbiter', 2) as Address,
    totalAmount: (field(raw, 'totalAmount', 3) as bigint) ?? 0n,
    releasedAmount: (field(raw, 'releasedAmount', 4) as bigint) ?? 0n,
    milestoneCount: (field(raw, 'milestoneCount', 5) as bigint) ?? 0n,
    funded: Boolean(field(raw, 'funded', 6)),
    status: Number(field(raw, 'status', 7) ?? 0),
  };
}

export function toMilestone(raw: unknown): Milestone | null {
  const amount = field(raw, 'amount', 0) as bigint | undefined;
  if (amount === undefined) return null;
  return { amount, released: Boolean(field(raw, 'released', 1)) };
}

export const DEAL_STATUS = ['Active', 'Completed', 'Disputed', 'Refunded'] as const;

export function statusMeta(status: number) {
  switch (status) {
    case 1:
      return { label: 'Completed', pill: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30' };
    case 2:
      return { label: 'Disputed', pill: 'bg-amber-500/10 text-amber-300 border-amber-500/30' };
    case 3:
      return { label: 'Refunded', pill: 'bg-rose-500/10 text-rose-300 border-rose-500/30' };
    default:
      return { label: 'Active', pill: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' };
  }
}

export function shortAddr(addr?: string): string {
  if (!addr) return '';
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function formatEth(value: bigint, maxFrac = 4): string {
  const n = Number(formatEther(value));
  return n.toLocaleString('en-US', { maximumFractionDigits: maxFrac });
}

export function sameAddr(a?: string, b?: string): boolean {
  return Boolean(a && b && a.toLowerCase() === b.toLowerCase());
}
