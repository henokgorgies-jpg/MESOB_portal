const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    // Resolve workspace root node_modules FIRST so that shared packages
    // like lucide-react are never loaded from two different locations
    // (which causes SVG prop hydration mismatches between SSR and client).
    config.resolve.modules = [
      path.resolve(__dirname, '../../node_modules'), // workspace root — wins
      path.resolve(__dirname, 'node_modules'),       // app-local fallback
      'node_modules',
    ];
    return config;
  },
  images: {
    domains: ['localhost', 'mesob.et', 'mesobcenter.et'],
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
    ],
  },
  async redirects() {
    return [
      { source: '/citizen', destination: '/citizen/dashboard', permanent: false },
      { source: '/admin',   destination: '/admin/dashboard',   permanent: false },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
