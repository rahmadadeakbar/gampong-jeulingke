import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'bandaacehkota.go.id',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'ulxcuotiwzalyaiirgib.supabase.co',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
