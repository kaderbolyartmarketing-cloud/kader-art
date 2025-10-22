import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'huntslonem.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // Remove experimental features that might cause issues
  // experimental: {
  //   optimizePackageImports: ['lucide-react', 'framer-motion'],
  // },
};

export default nextConfig;
