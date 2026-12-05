import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  allowedDevOrigins: ['172.30.93.209', '10.114.1.209'],
  turbopack: {
    // Tailwind CSS v4 loader (processes @import "tailwindcss" / @theme).
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
    // Optional connector SDKs pulled by the wagmi connectors barrel but unused here.
    resolveAlias: {
      '@coinbase/cdp-sdk': './src/lib/empty-module.ts',
      '@metamask/sdk': './src/lib/empty-module.ts',
    },
  },
};

export default nextConfig;
