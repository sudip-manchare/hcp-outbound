import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Playwright uses an isolated dev cache so it never attaches to a developer's
  // already-running local server.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  // Produces a minimal traced runtime for the production Docker image.
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        pathname: '/u/**',
      },
    ],
  },
  typescript: {
    // Test files use jest-dom matchers which need separate tsconfig handling
    // Type checking runs separately via `npm run type-check`
    ignoreBuildErrors: false,
  },
  async headers() {
    return [
      {
        source: '/audit/:path*',
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'no-referrer',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
