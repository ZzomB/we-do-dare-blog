import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  basePath: '/blog',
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
    formats: ['image/avif', 'image/webp'],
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
