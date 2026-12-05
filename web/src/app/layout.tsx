import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'Milestone Escrow — on-chain milestone payments',
  description:
    'Client funds a deal upfront; the contractor is paid milestone by milestone, with an arbiter able to refund disputed deals. Base Sepolia.',
  applicationName: 'Milestone Escrow',
  keywords: ['web3', 'escrow', 'ethereum', 'base', 'solidity', 'wagmi', 'viem', 'milestone'],
  openGraph: {
    title: 'Milestone Escrow — on-chain milestone payments',
    description:
      'Client funds a deal upfront; the contractor is paid milestone by milestone, with an arbiter able to refund disputed deals. Base Sepolia.',
    type: 'website',
    siteName: 'Milestone Escrow',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Milestone Escrow — on-chain milestone payments',
    description: 'On-chain milestone escrow on Base Sepolia — built with Solidity + Foundry + wagmi/viem.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-[#07090d] text-zinc-100 font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
