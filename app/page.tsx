import PostListSuspense from '@/components/features/blog/PostListSuspense';
import { getTagList } from '@/lib/notion';
import HeaderSection from '@/app/_components/HeaderSection';
import { Suspense } from 'react';
import TagSectionClient from '@/app/_components/TagSection.client';
import PostListSkeleton from '@/components/features/blog/PostListSkeleton';
import TagSectionSkeleton from '@/app/_components/TagSectionSkeleton';
import { getPublishedPosts } from '@/lib/notion';
import type { Metadata } from 'next';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string; sort?: string }>;
}): Promise<Metadata> {
  const { tag, sort } = await searchParams;
  const isFilteredView = Boolean(tag || sort);
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wedodare.com').replace(/\/$/, '');
  const blogUrl = `${baseUrl}/blog`;

  return {
    title: '블로그',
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
      index: !isFilteredView,
      follow: true,
      googleBot: {
        index: !isFilteredView,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

interface HomeProps {
  searchParams: Promise<{ tag?: string; sort?: string }>;
}

export default async function Home({ searchParams }: HomeProps) {
  const { tag, sort } = await searchParams;
  const selectedTag = tag || '전체';
  const selectedSort = sort || 'latest';

  // 서버사이드에서 필터링된 포스트 가져오기
  const tags = getTagList();
  const postsPromise = getPublishedPosts({ tag: selectedTag, sort: selectedSort });

  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wedodare.com').replace(/\/$/, '');
  const blogUrl = `${baseUrl}/blog`;

  // 구조화된 데이터 (Schema.org JSON-LD) - 블로그 사이트임을 명확히 표시
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'WeDoDare',
    description: '나를 이루는 작은 도전들 - 여행, 의료, 음악 등 다양한 분야의 도전과 경험을 공유하는 블로그',
    url: blogUrl,
    author: {
      '@type': 'Person',
      name: 'Joo',
      url: 'https://github.com/ZzomB',
    },
    publisher: {
      '@type': 'Organization',
      name: 'WeDoDare',
      url: baseUrl,
    },
    inLanguage: 'ko-KR',
  };

  return (
    <>
      {/* 구조화된 데이터 추가 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {/* min-h-screen으로 전체 높이 보장, grid로 3개 영역 분할 */}
      <div className="container py-8">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[200px_1fr]">
        {/* 좌측사이드바 */}
        <aside className="order-2 md:order-0">
          <Suspense fallback={<TagSectionSkeleton />}>
            <TagSectionClient tags={tags} selectedTag={selectedTag} />
          </Suspense>
        </aside>
        <div className="order-3 space-y-8 md:order-0">
          {/* 섹션 제목 */}
          <HeaderSection selectedTag={selectedTag} />
          {/* 블로그 카드 그리드 */}
          <Suspense fallback={<PostListSkeleton />}>
            <PostListSuspense postsPromise={postsPromise} />
          </Suspense>
        </div>
      </div>
    </div>
    </>
  );
}
