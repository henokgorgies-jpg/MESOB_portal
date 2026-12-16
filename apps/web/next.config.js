const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['isomorphic-dompurify', 'jsdom'],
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
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
      { protocol: 'https', hostname: 'mesob.et' },
      { protocol: 'https', hostname: 'www.mesob.et' },
      { protocol: 'https', hostname: 'wolkitemesob.et' },
      { protocol: 'https', hostname: 'www.wolkitemesob.et' },
      { protocol: 'https', hostname: 'staging.wolkitemesob.et' },
      { protocol: 'https', hostname: 'mesobcenter.et' },
    ],
  },
  async rewrites() {
    const apiProxyOrigin = process.env.API_PROXY_ORIGIN?.trim().replace(/\/+$/, '');
    if (!apiProxyOrigin) {
      return [];
    }
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiProxyOrigin}/api/v1/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      { source: '/citizen', destination: '/citizen/dashboard', permanent: false },
      { source: '/admin',   destination: '/admin/dashboard',   permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
