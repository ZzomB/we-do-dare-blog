'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useInView } from 'react-intersection-observer';
import { Loader2, Search, X } from 'lucide-react';
import { formatDate } from '@/lib/date';
import type { Post, TagFilterItem } from '@/types/blog';

const PAGE_SIZE = 10;

interface BlogHomeViewProps {
  posts: Post[];
  tags: TagFilterItem[];
  selectedTag: string;
  selectedSort: string;
  onSortChange?: (value: string) => void;
}

export function BlogHomeView({
  posts,
  tags,
  selectedTag,
  selectedSort,
  onSortChange,
}: BlogHomeViewProps) {
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const isComposingRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [, startTransition] = useTransition();

  const scheduleDebouncedQuery = (value: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    if (!value.trim()) {
      setDebouncedQuery('');
      return;
    }
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(value);
    }, 220);
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedTag, selectedSort, debouncedQuery]);

  useEffect(() => {
    if (pathname && pathname !== '/') {
      setLoadingSlug(null);
    }
  }, [pathname]);

  // 전체 공개 글 중 가장 최신 글 1개 (상단 보더리스 고정 강조용)
  const latestPost = useMemo(() => {
    if (posts.length === 0) return null;
    return [...posts].sort((a, b) => {
      const timeA = a.date ? new Date(a.date).getTime() : 0;
      const timeB = b.date ? new Date(b.date).getTime() : 0;
      return timeB - timeA;
    })[0];
  }, [posts]);

  const trimmedQuery = debouncedQuery.trim().toLowerCase();
  const isDefaultView =
    selectedTag === '전체' && selectedSort === 'latest' && trimmedQuery.length === 0;

  const filteredPosts = useMemo(() => {
    const filtered = posts.filter((post) => {
      if (isDefaultView && latestPost && post.id === latestPost.id) {
        return false;
      }

      const matchesTag =
        !selectedTag || selectedTag === '전체'
          ? true
          : Boolean(post.tags?.includes(selectedTag));

      if (!matchesTag) return false;

      if (!trimmedQuery) return true;

      const titleMatch = post.title.toLowerCase().includes(trimmedQuery);
      const descMatch = post.description?.toLowerCase().includes(trimmedQuery) ?? false;
      const tagMatch =
        post.tags?.some((tag) => tag.toLowerCase().includes(trimmedQuery)) ?? false;

      return titleMatch || descMatch || tagMatch;
    });

    return [...filtered].sort((a, b) => {
      const timeA = a.date ? new Date(a.date).getTime() : 0;
      const timeB = b.date ? new Date(b.date).getTime() : 0;
      return selectedSort === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [posts, selectedTag, selectedSort, trimmedQuery, isDefaultView, latestPost]);

  const visiblePosts = useMemo(
    () => filteredPosts.slice(0, visibleCount),
    [filteredPosts, visibleCount]
  );

  const hasMore = visibleCount < filteredPosts.length;

  const { ref, inView } = useInView({
    threshold: 0.5,
  });

  useEffect(() => {
    if (inView && hasMore) {
      setVisibleCount((prev) => prev + PAGE_SIZE);
    }
  }, [inView, hasMore]);

  const handleLinkClick = (slug: string) => {
    setLoadingSlug(slug);
    startTransition(() => {
      // 네비게이션 시작
    });
  };

  const handleToggleSort = () => {
    onSortChange?.(selectedSort === 'latest' ? 'oldest' : 'latest');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="space-y-9 sm:space-y-11">
        {/* 1. 컴팩트 블로그 인트로 */}
        <section className="space-y-1.5">
          <p className="text-primary text-xs font-semibold tracking-wide">
            나를 이루는 작은 도전들
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px] sm:leading-snug">
            부딪히고, 익히고, 쌓아가는 기록
          </h1>
        </section>

        {/* 2. 상단 고정 보더리스 최신 글 강조 */}
        {latestPost && (
          <section className="border-b border-border pb-9 sm:pb-11">
            <Link
              href={`/${latestPost.slug}`}
              onClick={() => handleLinkClick(latestPost.slug)}
              className={`group post-row-wash -mx-4 block px-4 py-3 ${
                loadingSlug === latestPost.slug ? 'pointer-events-none' : ''
              }`}
            >
              <article
                className={`grid items-start gap-5 sm:gap-8 ${
                  latestPost.coverImage ? 'grid-cols-1 md:grid-cols-12' : 'grid-cols-1 max-w-2xl'
                }`}
              >
                {latestPost.coverImage && (
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted md:col-span-6">
                    <Image
                      src={latestPost.coverImage}
                      alt={latestPost.title}
                      fill
                      priority
                      sizes="(max-width: 768px) 100vw, 440px"
                      className="object-cover"
                    />
                  </div>
                )}

                <div
                  className={`space-y-3 ${latestPost.coverImage ? 'md:col-span-6 md:pt-1' : ''}`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-primary font-semibold">최신 글</span>
                    {latestPost.tags && latestPost.tags.length > 0 && (
                      <>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-muted-foreground">
                          {latestPost.tags.join(', ')}
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="text-xl font-bold leading-snug tracking-tight sm:text-2xl">
                    <span className="title-underline-slide">{latestPost.title}</span>
                  </h2>

                  {latestPost.description && (
                    <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed">
                      {latestPost.description}
                    </p>
                  )}

                  {latestPost.date && (
                    <div className="text-muted-foreground pt-1 text-xs">
                      <time dateTime={latestPost.date}>{formatDate(latestPost.date)}</time>
                    </div>
                  )}
                </div>
              </article>

              {loadingSlug === latestPost.slug && (
                <div className="bg-background/85 absolute -inset-2 z-40 flex items-center justify-center rounded-xl backdrop-blur-sm">
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="text-primary h-5 w-5 animate-spin" />
                    <span className="text-xs font-medium">로딩 중...</span>
                  </div>
                </div>
              )}
            </Link>
          </section>
        )}

        {/* 3. 태그 필터 바 + 같은 높이 인라인 검색창 + 경량 정렬 토글 */}
        <section className="space-y-6">
          <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <nav
              aria-label="태그 필터"
              className="no-scrollbar flex items-center gap-4 overflow-x-auto"
            >
              {tags.map((tag) => {
                const isSelected = tag.name === selectedTag;
                const params = new URLSearchParams();
                if (tag.name !== '전체') {
                  params.set('tag', tag.name);
                }
                if (selectedSort && selectedSort !== 'latest') {
                  params.set('sort', selectedSort);
                }
                const query = params.toString();
                const href = query ? `/?${query}` : '/';

                return (
                  <Link
                    href={href}
                    key={tag.id}
                    scroll={false}
                    className={`shrink-0 border-b-2 pb-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'border-primary text-foreground font-semibold'
                        : 'border-transparent text-muted-foreground font-medium hover:text-foreground'
                    }`}
                  >
                    <span>{tag.name}</span>
                    <span className="ml-1 opacity-55">{tag.count}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-3">
              <div className="relative flex-1 sm:w-52">
                <Search
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onCompositionStart={() => {
                    isComposingRef.current = true;
                  }}
                  onCompositionEnd={(e) => {
                    isComposingRef.current = false;
                    const value = e.currentTarget.value;
                    setSearchQuery(value);
                    scheduleDebouncedQuery(value);
                  }}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSearchQuery(value);
                    if (!isComposingRef.current) {
                      scheduleDebouncedQuery(value);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      if (debounceTimerRef.current) {
                        clearTimeout(debounceTimerRef.current);
                      }
                      setDebouncedQuery(searchQuery);
                    }
                  }}
                  placeholder="제목·키워드 검색"
                  aria-label="게시글 제목 또는 키워드 검색"
                  className="bg-muted/80 border-border text-foreground placeholder:text-muted-foreground focus:border-primary/60 w-full rounded-lg border py-1.5 pr-7 pl-8 text-xs transition-colors outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      if (debounceTimerRef.current) {
                        clearTimeout(debounceTimerRef.current);
                      }
                      setSearchQuery('');
                      setDebouncedQuery('');
                    }}
                    aria-label="검색어 지우기"
                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleToggleSort}
                className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer text-xs transition-colors"
                aria-label="정렬 방식 변경"
              >
                {selectedSort === 'latest' ? '최신순 ↓' : '오래된순 ↑'}
              </button>
            </div>
          </div>

          {/* 4. 가로형 리스트 피드 (썸네일 없는 글은 우측 여백으로 폭 통일 + 최소 높이로 스크롤 점프 방지) */}
          <div className="min-h-[60vh]">
            {visiblePosts.length > 0 ? (
              <div className="divide-y divide-border">
                {visiblePosts.map((post) => (
                  <Link
                    href={`/${post.slug}`}
                    key={post.id}
                    onClick={() => handleLinkClick(post.slug)}
                    className={`group post-row-wash -mx-3 block px-3 py-5 first:pt-2 ${
                      loadingSlug === post.slug ? 'pointer-events-none' : ''
                    }`}
                  >
                    <article className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-center sm:gap-8">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {post.tags && post.tags.length > 0 && (
                            <span className="text-primary font-medium">
                              {post.tags.join(' · ')}
                            </span>
                          )}
                          {post.tags && post.tags.length > 0 && post.date && (
                            <span className="text-muted-foreground">·</span>
                          )}
                          {post.date && (
                            <time dateTime={post.date} className="text-muted-foreground">
                              {formatDate(post.date)}
                            </time>
                          )}
                        </div>

                        <h3 className="text-base font-bold leading-snug tracking-tight sm:text-lg">
                          <span className="title-underline-slide">{post.title}</span>
                        </h3>

                        {post.description && (
                          <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">
                            {post.description}
                          </p>
                        )}
                      </div>

                      {post.coverImage ? (
                        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:aspect-[16/10] sm:w-36">
                          <Image
                            src={post.coverImage}
                            alt={post.title}
                            fill
                            sizes="(max-width: 640px) 100vw, 144px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className="hidden shrink-0 sm:block sm:w-36"
                          aria-hidden="true"
                        />
                      )}
                    </article>

                    {loadingSlug === post.slug && (
                      <div className="bg-background/85 absolute inset-0 z-40 flex items-center justify-center rounded-lg backdrop-blur-sm">
                        <div className="flex items-center gap-2">
                          <Loader2 className="text-primary h-4 w-4 animate-spin" />
                          <span className="text-xs font-medium">로딩 중...</span>
                        </div>
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-16 text-center">
                <p className="text-muted-foreground text-sm">
                  {trimmedQuery
                    ? `"${debouncedQuery.trim()}"에 해당하는 포스트가 없습니다.`
                    : '포스트가 없습니다.'}
                </p>
              </div>
            )}

            {hasMore && <div ref={ref} className="h-10" />}
          </div>
        </section>
      </div>
    </div>
  );
}

interface BlogHomeClientProps {
  posts: Post[];
  tags: TagFilterItem[];
}

export default function BlogHomeClient({ posts, tags }: BlogHomeClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedTag = searchParams.get('tag') || '전체';
  const selectedSort = searchParams.get('sort') === 'oldest' ? 'oldest' : 'latest';

  const handleSortChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'latest') {
      params.delete('sort');
    } else {
      params.set('sort', value);
    }
    const query = params.toString();
    router.push(query ? `/?${query}` : '/', { scroll: false });
  };

  return (
    <BlogHomeView
      posts={posts}
      tags={tags}
      selectedTag={selectedTag}
      selectedSort={selectedSort}
      onSortChange={handleSortChange}
    />
  );
}
