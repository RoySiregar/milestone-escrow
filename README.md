# Milestone Escrow — on-chain milestone payments

A Web3 **write-path** proof of work: a smart-contract escrow where a client funds a deal upfront and the contractor is paid **milestone by milestone**, with an **arbiter** able to refund the remaining funds if the deal is disputed.

> **Status**
> - ✅ **Phase 1 — Smart contract + Foundry tests + deploy script + CI**
> - ✅ **Phase 2 — Next.js + wagmi/viem dApp** (create / fund / approve / dispute / refund, role-aware UI)

---

## What it does

- A **client** and a **contractor** agree on a deal split into ordered **milestones**.
- The client **funds the full amount upfront** into the escrow contract.
- The **client or arbiter** releases milestones **in order**; each release pays the contractor (native ETH).
- Either party can mark a **funded** deal as **disputed**; the **arbiter** can **refund the remaining** (unreleased) funds to the client.
- Runs on **Base Sepolia** (testnet).

## Roles

| Role | Can do |
|---|---|
| **Client** | Create deal, fund it, approve/release milestones, dispute |
| **Contractor** | Receive milestone payments, dispute |
| **Arbiter** | Approve/release milestones, refund remaining funds when disputed |

## Flow

```
createDeal(contractor, arbiter, [m1, m2, ...])
        │
        ▼
   fundDeal{value = total}        (client, exact total, once)
        │
        ▼
approveMilestone(0) → pay m1      (client or arbiter, sequential)
approveMilestone(1) → pay m2
        │
        ├── all released → Status.Completed
        │
        └── dispute() → Status.Disputed → refund() (arbiter) → pay remaining to client → Status.Refunded
```

## Contract API (`contracts/src/MilestoneEscrow.sol`)

**Write**
- `createDeal(address contractor, address arbiter, uint256[] amounts) returns (uint256 dealId)`
- `fundDeal(uint256 dealId) payable` — `msg.value` must equal the deal total; client only; once.
- `approveMilestone(uint256 dealId, uint256 index)` — client or arbiter; sequential.
- `dispute(uint256 dealId)` — client or contractor; requires funded.
- `refund(uint256 dealId)` — arbiter only; requires disputed; refunds remaining.

**Read**
- `dealCount()`
- `getDeal(uint256 dealId) returns (Deal)`
- `getMilestone(uint256 dealId, uint256 index) returns (Milestone)`

**Events:** `DealCreated`, `Funded`, `MilestoneReleased`, `Disputed`, `Refunded`, `DealCompleted`.

## Security & design decisions

- **Checks-Effects-Interactions + manual `nonReentrant`** on fund/approve/refund; state is updated before ETH transfers.
- **Role-based access control** (client / contractor / arbiter) with custom errors.
- **Full funding required** before any release; milestones released **in order**; max **32** milestones.
- **No direct ETH receive** (only `fundDeal`), so stray transfers revert instead of getting stuck.
- **Sequential accounting** keeps `releasedAmount` consistent with paid milestones.
- ⚠️ **Unaudited** — Base Sepolia **testnet only**. Do not use with real funds.

**Known limitations (future work):** no platform fee, no partial top-up after funding, dispute resolution is limited to arbiter refund, no upgradeability, single native asset (no ERC-20 yet).

---

## Getting started (contracts)

**Prerequisites:** [Foundry](https://book.getfoundry.sh/getting-started/installation) + Git.
> On Windows, use **WSL** (recommended) or Git Bash for `forge`.

```bash
# 1) install Foundry (WSL / Git Bash)
curl -L https://foundry.paradigm.xyz | bash
foundryup

# 2) project deps
cd contracts
forge install foundry-rs/forge-std --no-commit

# 3) env
cp .env.example .env      # fill BASE_SEPOLIA_RPC_URL, PRIVATE_KEY, BASESCAN_API_KEY

# 4) build & test
forge build
forge test -vvv
```

## Deploy to Base Sepolia

```bash
# from contracts/
forge script script/Deploy.s.sol:Deploy \
  --rpc-url base_sepolia \
  --broadcast -vvvv

# verify on Basescan (copy the deployed address from the output)
forge verify-contract <ADDRESS> src/MilestoneEscrow.sol:MilestoneEscrow \
  --chain base-sepolia \
  --verifier etherscan \
  --etherscan-api-key $BASESCAN_API_KEY
```

## Web dApp (Next.js + wagmi)

The frontend lives in `web/` (Next.js 16 App Router, wagmi v3, viem, Tailwind v4).
Connectors: **injected wallets (MetaMask / Rabby)** on **Base Sepolia**.

```bash
cd web
npm install
cp .env.example .env.local        # set NEXT_PUBLIC_ESCROW_ADDRESS (from the deploy step)
npm run dev                       # http://localhost:3000
# production
npm run build && npm run start
```

Notes:
- ABI + contract address + helpers live in `web/src/lib/escrow.ts`.
- Contract must be **deployed to Base Sepolia** first; paste its address into `.env.local`.
- The app reads deals over public RPC (no wallet needed to **view**); connecting a wallet enables **write** actions (create/fund/approve/dispute/refund).
- Build hardening mirrors OnChain Radar: `ox` override + `scripts/fix-ox.mjs` postinstall guard, Tailwind v4 Turbopack loader, system fonts (no network at build).

## CI

- `.github/workflows/contracts.yml` — `forge fmt --check`, `forge build`, `forge test` on `contracts/**`.
- `.github/workflows/web.yml` — `npm install`, `npm run lint`, `npm run build` on `web/**`.

## Project structure

```
milestone-escrow/
├─ contracts/                     # Foundry project
│  ├─ src/MilestoneEscrow.sol
│  ├─ test/MilestoneEscrow.t.sol
│  ├─ script/Deploy.s.sol
│  ├─ foundry.toml
│  └─ .env.example
├─ web/                           # Next.js 16 + wagmi/viem dApp
│  ├─ src/app/{layout,page,globals.css}
│  ├─ src/components/{Providers,ConnectBar,CreateDealForm,DealCard,DealsList}.tsx
│  ├─ src/lib/{wagmi,escrow,empty-module}.ts
│  ├─ next.config.ts / tsconfig.json / eslint.config.mjs
│  ├─ scripts/fix-ox.mjs          # postinstall guard for broken nested ox types
│  └─ .env.example
├─ .github/workflows/{contracts,web}.yml
├─ README.md
└─ .gitignore
```

## Roadmap

- Contract verification + record the deployed address in this README.
- Live **events timeline** feed (read contract logs).
- UI unit tests (Vitest) + e2e (Playwright).
- Optional: ERC-20 payments, platform fee, richer dispute flow.

## Disclaimer

This contract is **unaudited** and intended for **educational / testnet demonstration** only. Use at your own risk; never deploy to mainnet with real funds without an audit.
