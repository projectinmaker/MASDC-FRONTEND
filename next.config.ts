import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  env: {
    NEXT_PUBLIC_BASE_PATH: '',
    NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION: process.env.MIDTRANS_IS_PRODUCTION || 'false',
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY || '',
  },
  /* config options here */
  typescript: {
    ignoreBuildErrors: true
  },
  reactStrictMode: false,
  experimental: {
    serverActions: {
      bodySizeLimit: '2gb'
    }
  },
  serverExternalPackages: ['pdf-parse']
};

export default nextConfig;
