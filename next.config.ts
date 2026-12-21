import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  basePath: '/blog',
  async headers() {
    return [
      {
        source: '/:path*',
        basePath: false,
        has: [{ type: 'host', value: '.*\\.vercel\\.app' }],
        missing: [{ type: 'header', key: 'x-wedodare-via', value: 'www' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/blog',
        basePath: false,
        permanent: true,
      },
    ];
  },
  /* config options here */
  images: {
    // 모든 블로그 이미지는 img.wedodare.com(Cloudflare Edge 1년 캐시)에서 직접 서빙
    // Vercel Image Optimization 할당량(Transformations / Cache Writes) 소모 0%
    unoptimized: true,
    formats: ['image/webp'],
    minimumCacheTTL: 2678400, // 31일 (unoptimized 해제 시 안전장치)
    deviceSizes: [640, 828, 1200],
    imageSizes: [32, 64, 128, 256],
    remotePatterns: [
      {
        hostname: 'picsum.photos',
      },
      {
        hostname: 'images.unsplash.com',
      },
      {
        hostname: 'prod-files-secure.s3.us-west-2.amazonaws.com',
      },
      {
        hostname: '**.amazonaws.com',
      },
      {
        hostname: 'drive.google.com',
      },
      {
        hostname: 'lh3.googleusercontent.com',
      },
      {
        hostname: '**.googleusercontent.com',
      },
      {
        hostname: 'img.wedodare.com',
      },
    ],
  },
  // 노션 마크다운은 next-mdx-remote-client로 처리하므로
  // @next/mdx 설정 제거 (직렬화 문제 해결)
  pageExtensions: ['ts', 'tsx', 'js', 'jsx'],
};

export default nextConfig;
