import Link from 'next/link';
import { getPostBySlug, getPublishedPosts } from '@/lib/notion';
import { formatDate } from '@/lib/date';
import { MDXRemote } from 'next-mdx-remote-client/rsc';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypePrettycode from 'rehype-pretty-code';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import rehypeMdxToElement from '@/lib/rehype-mdx-to-element';
import rehypeGoogleDriveEmbed from '@/lib/rehype-google-drive-embed';
import rehypeSoftBreak from '@/lib/rehype-soft-break';
import rehypeRemoveUserContentPrefix from '@/lib/rehype-remove-user-content-prefix';
import rehypeShiftHeadings from '@/lib/rehype-shift-headings';
import withSlugs from 'rehype-slug';
import withToc from '@stefanprobst/rehype-extract-toc';
import withTocExport from '@stefanprobst/rehype-extract-toc/mdx';
import GiscusComments from '@/components/GiscusComments';
import ShareButton from '@/components/ShareButton';
import TableOfContents from '@/components/TableOfContents';
import ReadingProgressBar from '@/components/ReadingProgressBar';
import RemoveUserContentPrefix from '@/components/RemoveUserContentPrefix';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { Suspense } from 'react';
import PostNavigation from '@/components/features/blog/PostNavigation';
import PostNavigationSkeleton from '@/components/features/blog/PostNavigationSkeleton';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await getPostBySlug(slug);

  if (!post) {
    return {
      title: '포스트를 찾을 수 없습니다.',
      description: '포스트를 찾을 수 없습니다.',
    };
  }

  const isNoIndex = post.tags?.includes('noindex') || false;
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wedodare.com').replace(/\/$/, '');
  const postUrl = `${baseUrl}/blog/${slug}`;
  const description = post.description || `${post.title} - WeDoDare`;

  const ogImageUrl = post.coverImage
    ? post.coverImage
    : `${baseUrl}/blog/api/og/blog/${slug}`;
  const ogImages = post.coverImage
    ? [
        {
          url: post.coverImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ]
    : [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ];

  return {
    title: post.title,
    description,
    keywords: post.tags,
    authors: [{ name: post.author || 'Joo' }],
    publisher: 'Joo',
    alternates: {
      canonical: postUrl,
    },
    openGraph: {
      title: post.title,
      description,
      url: postUrl,
      siteName: 'WeDoDare',
      type: 'article',
      locale: 'ko_KR',
      publishedTime: post.date,
      modifiedTime: post.modifiedDate || post.date,
      authors: [post.author || 'Joo'],
      tags: post.tags,
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      images: [ogImageUrl],
    },
    robots: {
      index: !isNoIndex,
      follow: !isNoIndex,
      googleBot: {
        index: !isNoIndex,
        follow: !isNoIndex,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

interface TocEntry {
  value: string;
  depth: number;
  id?: string;
  children?: Array<TocEntry>;
}

export const generateStaticParams = async () => {
  const { posts } = await getPublishedPosts();
  return posts.map((post) => ({ slug: post.slug }));
};

export const revalidate = 86400; // 24시간마다 캐시 재검증 (초 단위)

interface BlogPostProps {
  params: Promise<{ slug: string }>;
}

export default async function BlogPost({ params }: BlogPostProps) {
  const { slug } = await params;
  const { markdown, post } = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  // TOC 추출을 위한 컴파일 - 실제 렌더링과 동일한 플러그인 설정 사용
  // remark-gfm을 추가하여 동일한 ID 생성 보장
  // Turbopack 호환성을 위해 동적 import 사용
  let tocData: any = null;
  try {
    const { compile } = await import('@mdx-js/mdx');
    const { data } = await compile(markdown, {
      remarkPlugins: [remarkGfm], // 실제 렌더링과 동일하게 remark-gfm 추가
      rehypePlugins: [
        rehypeShiftHeadings, // 본문 헤딩을 h2~h6으로 한 단계 내려 페이지당 단일 h1 유지
        withSlugs,
        rehypeRemoveUserContentPrefix, // user-content- 접두사 제거
        withToc,
        withTocExport,
        /** Optionally, provide a custom name for the export. */
        // [withTocExport, { name: 'toc' }],
      ],
    });
    tocData = data;
  } catch (error) {
    // TOC 추출 실패 시에도 페이지는 정상적으로 렌더링되도록 함
    console.warn('TOC 추출 실패:', error);
  }

  // 구조화된 데이터 (Schema.org JSON-LD) - BlogPosting + BreadcrumbList
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wedodare.com').replace(/\/$/, '');
  const blogUrl = `${baseUrl}/blog`;
  const postUrl = `${blogUrl}/${slug}`;
  const ogImageUrl = post.coverImage
    ? post.coverImage
    : `${baseUrl}/blog/api/og/blog/${slug}`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${postUrl}#article`,
        headline: post.title,
        description: post.description || `${post.title} - WeDoDare`,
        image: [ogImageUrl],
        datePublished: post.date,
        dateModified: post.modifiedDate || post.date,
        author: {
          '@type': 'Person',
          '@id': `${baseUrl}/about#person`,
          name: post.author || 'Joo',
          url: `${baseUrl}/about`,
        },
        publisher: {
          '@type': 'Organization',
          '@id': `${baseUrl}/#organization`,
          name: 'WeDoDare',
          url: baseUrl,
          logo: {
            '@type': 'ImageObject',
            url: `${baseUrl}/logo-light.png`,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': postUrl,
        },
        isPartOf: {
          '@id': `${blogUrl}#blog`,
        },
        keywords: post.tags?.join(', '),
        articleSection: 'Blog',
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
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: postUrl,
          },
        ],
      },
    ],
  };

  const hasToc = Array.isArray(tocData?.toc) && tocData.toc.length > 0;

  return (
    <>
      {/* 구조화된 데이터 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <ReadingProgressBar />
      <div className="py-8 sm:py-12">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_220px] lg:gap-12">
            <article className="min-w-0">
              {/* 블로그 헤더 */}
              <header className="space-y-3.5 border-b border-border pb-6">
                {post.tags && post.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
                    {post.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/?tag=${encodeURIComponent(tag)}`}
                        className="text-primary font-semibold underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-75"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                )}

                <h1 className="text-2xl font-bold leading-[1.3] tracking-tight sm:text-[34px] sm:leading-[1.28]">
                  {post.title}
                </h1>

                {/* 메타 정보 + 상단 미니멀 공유 아이콘 */}
                <div className="text-muted-foreground flex items-center justify-between pt-1 text-[13px]">
                  <div className="flex items-center gap-2">
                    {post.author && <span>{post.author}</span>}
                    {post.author && post.date && <span>·</span>}
                    {post.date && (
                      <time dateTime={post.date}>{formatDate(post.date)}</time>
                    )}
                  </div>
                  <div className="-mr-1.5">
                    <ShareButton />
                  </div>
                </div>
              </header>

              {/* 모바일 전용 목차 (비고정 접이식) */}
              {hasToc && (
                <div className="mt-6 lg:hidden">
                  <details className="bg-muted/60 rounded-xl border border-border px-4 py-3 text-sm">
                    <summary className="cursor-pointer font-semibold">목차 보기</summary>
                    <div className="mt-3 border-l border-border pl-3">
                      <TableOfContents toc={tocData.toc as TocEntry[]} />
                    </div>
                  </details>
                </div>
              )}

              {/* 블로그 본문 */}
              <div className="prose prose-neutral dark:prose-invert prose-headings:scroll-mt-[calc(var(--header-height)+1.25rem)] prose-headings:tracking-tight prose-p:leading-[1.8] mt-8 max-w-none text-base sm:text-[17px]">
                <RemoveUserContentPrefix />
                <MDXRemote
                  source={markdown}
                  options={{
                    mdxOptions: {
                      remarkPlugins: [remarkGfm],
                      rehypePlugins: [
                        rehypeMdxToElement, // MDX 특수 노드를 일반 element로 변환 (가장 먼저 실행)
                        rehypeSoftBreak, // soft break (Shift+Enter) 처리
                        [rehypeGoogleDriveEmbed, { postTitle: post.title }], // Google Drive embed 변환 + 상단 이미지 eager 로딩 및 alt 보강
                        rehypeShiftHeadings, // 본문 헤딩을 h2~h6으로 한 단계 내려 페이지당 단일 h1 유지
                        rehypeSlug, // 헤딩에 ID 추가
                        rehypePrettycode, // 코드 하이라이팅
                        [
                          rehypeSanitize, // XSS 방지를 위한 보안 레이어
                          {
                            ...defaultSchema,
                            tagNames: [
                              ...(defaultSchema.tagNames || []),
                              'del', // 취소선 태그
                              'u', // 밑줄 태그
                              'iframe', // Google Drive embed용
                              'br', // soft break용
                            ],
                            attributes: {
                              ...defaultSchema.attributes,
                              u: ['className', 'id'],
                              del: ['className', 'id'],
                              div: ['className', 'style'],
                              a: [...(defaultSchema.attributes?.a || []), 'target', 'rel'],
                              img: [
                                ...(defaultSchema.attributes?.img || []),
                                'className',
                                'loading',
                                'decoding',
                                'fetchPriority',
                                'fetchpriority',
                                'style',
                              ],
                              // 헤딩 태그에 id 속성 허용 (목차 기능을 위해 필수)
                              h1: ['id'],
                              h2: ['id'],
                              h3: ['id'],
                              h4: ['id'],
                              h5: ['id'],
                              h6: ['id'],
                              iframe: [
                                'src',
                                'title',
                                'loading',
                                'width',
                                'height',
                                'allow',
                                'allowFullScreen',
                                'frameBorder',
                                'className',
                                'style',
                              ],
                            },
                            protocols: {
                              ...defaultSchema.protocols,
                              src: ['https'],
                            },
                          },
                        ],
                        rehypeRemoveUserContentPrefix, // user-content- 접두사 제거 (모든 플러그인 실행 후 마지막에 실행)
                      ],
                    },
                  }}
                />
              </div>

              {/* 이전/다음 포스트 네비게이션 및 공유 버튼 (부분적 Suspense) */}
              <Suspense fallback={<PostNavigationSkeleton />}>
                <PostNavigation currentSlug={slug} />
              </Suspense>

              {/* 댓글 시스템 (부분적 Suspense) */}
              <Suspense fallback={<div className="h-32 animate-pulse bg-muted/30 rounded-xl" />}>
                <GiscusComments />
              </Suspense>
            </article>

            {/* 데스크톱 우측 슬림 목차 */}
            <aside className="relative hidden lg:block">
              <div className="sticky top-[var(--sticky-top)] pt-1">
                {hasToc && (
                  <div className="border-l border-border pl-3.5">
                    <h3 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                      On this page
                    </h3>
                    <div
                      className="overflow-y-auto overscroll-contain pr-2"
                      style={{
                        maxHeight: 'calc(100vh - var(--sticky-top) - 10rem)',
                      }}
                    >
                      <TableOfContents toc={tocData.toc as TocEntry[]} />
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}
