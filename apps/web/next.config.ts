import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL}/api/:path*`,
      },
      {
        source: '/socket.io/:path*',
        destination: `${process.env.NEXT_PUBLIC_SOCKET_URL}/socket.io/:path*`,
      },
    ];
  },
  experimental: {
    optimizePackageImports: [
      '@homelab/ui',
      '@homelab/charts',
      'lucide-react',
      'recharts',
    ],
  },
};

export default nextConfig;
