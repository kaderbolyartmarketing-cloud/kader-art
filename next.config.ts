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
      {
        protocol: 'https',
        hostname: 'images.squarespace-cdn.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  async redirects() {
    return [
      // Legacy Squarespace catalog. Product pages (/shop/p/{slug}) are handled by the route
      // handler at src/app/shop/p/[slug]/route.ts because they need a database lookup.
      { source: '/shop', destination: '/artwork', permanent: true },
      { source: '/shop/:category', destination: '/artwork', permanent: true },
    ]
  },
  // Remove experimental features that might cause issues
  // experimental: {
  //   optimizePackageImports: ['lucide-react', 'framer-motion'],
  // },
};

export default nextConfig;
