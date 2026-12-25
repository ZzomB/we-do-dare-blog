import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getPublishedPosts } from '@/lib/notion';
import type { TagFilterItem } from '@/types/blog';
import BlogHomeClient, { BlogHomeView } from '@/app/_components/BlogHomeClient';

// ISR(1시간)로 정적 캐싱하여 매 요청마다 동적 SSR 함수 실행 방지
export const revalidate = 3600;

const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wedodare.com').replace(/\/$/, '');
const blogUrl = `${baseUrl}/blog`;

export const metadata: Metadata = {
  title: 'WeDoDare 블로그 — 나를 이루는 작은 도전들',
  description: '나를 이루는 작은 도전들 - 여행, 의료, 음악 등 다양한 분야의 도전과 경험들을 공유하는 블로그',
  keywords: ['challenges', 'dare', 'travel', 'medical', 'disease', 'sing', 'vocal', '블로그', '도전', '여행', '의료'],
  authors: [{ name: 'Joo', url: 'https://github.com/ZzomB' }],
  creator: 'Joo',
  publisher: 'Joo',
  alternates: {
    canonical: blogUrl,
  },
  openGraph: {
    title: 'WeDoDare Blog - 나를 이루는 작은 도전들',
    description: '나를 이루는 작은 도전들 - 여행, 의료, 음악 등 다양한 분야의 도전과 경험을 공유하는 블로그',
    url: blogUrl,
    siteName: 'WeDoDare',
    type: 'website',
    locale: 'ko_KR',
    images: [
      {
        url: `${blogUrl}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: 'WeDoDare',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'WeDoDare Blog - 나를 이루는 작은 도전들',
    description: '나를 이루는 작은 도전들 - 여행, 의료, 음악 등 다양한 분야의 도전과 경험을 공유하는 블로그',
    images: [`${blogUrl}/opengraph-image`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default async function Home() {
  const { posts } = await getPublishedPosts({ pageSize: 100 });

  const tagCountMap = new Map<string, number>();
  posts.forEach((post) => {
    post.tags?.forEach((tag) => {
      tagCountMap.set(tag, (tagCountMap.get(tag) || 0) + 1);
    });
  });

  const tags: TagFilterItem[] = [
    {
      id: 'all',
      name: '전체',
      count: posts.length,
    },
    ...Array.from(tagCountMap.entries()).map(([tagName, count]) => ({
      id: tagName.toLowerCase().replace(/\s+/g, '-'),
      name: tagName,
      count,
    })),
  ];

  // 구조화된 데이터 (Schema.org JSON-LD) - 블로그 + 브레드크럼 통합 그래프
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${blogUrl}#blog`,
        name: 'WeDoDare Blog',
        description:
          '나를 이루는 작은 도전들 - 여행, 의료, 음악 등 다양한 분야의 도전과 경험들을 공유하는 블로그',
        url: blogUrl,
        isPartOf: {
          '@id': `${baseUrl}/#website`,
        },
        author: {
          '@type': 'Person',
          '@id': `${baseUrl}/about#person`,
          name: 'Joo',
          url: `${baseUrl}/about`,
        },
        publisher: {
          '@type': 'Organization',
          '@id': `${baseUrl}/#organization`,
          name: 'WeDoDare',
          url: baseUrl,
        },
        inLanguage: 'ko-KR',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'WeDoDare',
            item: baseUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: blogUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      {/* 구조화된 데이터 추가 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Suspense
        fallback={
          <BlogHomeView
            posts={posts}
            tags={tags}
            selectedTag="전체"
            selectedSort="latest"
          />
        }
      >
        <BlogHomeClient posts={posts} tags={tags} />
      </Suspense>
    </>
  );
}
