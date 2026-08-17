import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  reactCompiler: true,
  cacheComponents: true,
  experimental: {
    serverActions: {
      bodySizeLimit: '15mb',
    }
  },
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
    loader: 'custom',
    loaderFile: './src/lib/supabase/image-loader.ts',
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '54321',
        pathname: '/storage/v1/object/public/**',
      },
      // 2.6: producción — necesario para que next/image optimice las imágenes
      // servidas desde Supabase Storage.
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
      { protocol: 'https', hostname: '*.supabase.in', pathname: '/storage/v1/object/public/**' },
    ],
  }
};

export default nextConfig;
