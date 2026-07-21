import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  reactCompiler: true,
  cacheComponents: true,
  cacheLife: {
    exchange: {
      stale: 5 * 60,
      revalidate: 15 * 60,
      expire: 60 * 60,
    },
    storefront: {
      stale: 60,
      revalidate: 5 * 60,
      expire: 60 * 60,
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '54321',
        pathname: '/storage/v1/object/public/**',
      },
      // Cuando pases a producción, añade aquí el dominio de supabase.com
    ],
  }
};

export default nextConfig;
