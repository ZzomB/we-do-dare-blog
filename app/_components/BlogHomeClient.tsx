'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useInView } from 'react-intersection-observer';
import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PostCard } from '@/components/features/blog/PostCard';
import type { Post, TagFilterItem } from '@/types/blog';

const PAGE_SIZE = 9;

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
  const [isTagMenuOpen, setIsTagMenuOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedTag, selectedSort]);

  useEffect(() => {
    if (pathname && pathname !== '/') {
      setLoadingSlug(null);
    }
  }, [pathname]);

  const filteredPosts = useMemo(() => {
    const filtered =
      selectedTag && selectedTag !== '전체'
        ? posts.filter((post) => post.tags?.includes(selectedTag))
        : posts;

    return [...filtered].sort((a, b) => {
      const timeA = a.date ? new Date(a.date).getTime() : 0;
      const timeB = b.date ? new Date(b.date).getTime() : 0;
      return selectedSort === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [posts, selectedTag, selectedSort]);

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
      // 네비게이션이 시작됨
    });
  };

  return (
    <div className="container py-8">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[200px_1fr]">
        {/* 좌측사이드바 */}
        <aside className="order-2 md:order-0">
          <Card className={`${!isTagMenuOpen ? 'pb-2 gap-2 md:pb-6 md:gap-6' : ''}`}>
            <CardHeader
              className="cursor-pointer md:cursor-default"
              onClick={() => setIsTagMenuOpen(!isTagMenuOpen)}
            >
              <CardTitle className="flex items-center justify-between">
                <span>태그목록</span>
                <span className="md:hidden">
                  {isTagMenuOpen ? (
                    <ChevronUp className="h-5 w-5" />
                  ) : (
                    <ChevronDown className="h-5 w-5" />
                  )}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent
              className={`overflow-hidden md:block ${
                isMounted ? 'transition-all duration-300 ease-in-out' : ''
              } ${
                isTagMenuOpen
                  ? 'max-h-[1000px] opacity-100 pb-0'
                  : 'max-h-0 opacity-0 pb-0 md:max-h-[1000px] md:opacity-100'
              }`}
            >
              <div className="flex flex-col gap-3">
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
                    <Link href={href} key={tag.id} scroll={false}>
                      <div
                        className={`flex items-center justify-between rounded-md p-1.5 text-base transition-colors ${
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:bg-muted-foreground/10'
                        }`}
                      >
                        <span>{tag.name}</span>
                        <span>{tag.count}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </aside>

        <div className="order-3 space-y-8 md:order-0">
          {/* 섹션 제목 */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {selectedTag && selectedTag !== '전체'
                  ? `${selectedTag} 관련 글`
                  : '블로그 목록'}
              </h1>
            </div>
            <Select
              value={selectedSort}
              onValueChange={(value) => onSortChange?.(value)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="정렬 방식 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="latest">최신순</SelectItem>
                <SelectItem value="oldest">오래된순</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 블로그 카드 그리드 */}
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visiblePosts.length > 0 ? (
                visiblePosts.map((post) => (
                  <Link
                    href={`/${post.slug}`}
                    key={post.id}
                    onClick={() => handleLinkClick(post.slug)}
                    className={`relative block ${
                      loadingSlug === post.slug ? 'pointer-events-none' : ''
                    }`}
                  >
                    <PostCard post={post} />
                    {loadingSlug === post.slug && (
                      <div className="bg-background/90 absolute -inset-2 z-50 flex items-center justify-center rounded-lg backdrop-blur-md transition-opacity duration-300">
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="text-primary h-6 w-6 animate-spin" />
                          <span className="text-sm font-medium">로딩 중...</span>
                        </div>
                      </div>
                    )}
                  </Link>
                ))
              ) : (
                <div className="py-12 text-center">
                  <p className="text-muted-foreground text-lg">포스트가 없습니다.</p>
                </div>
              )}
            </div>
            {hasMore && <div ref={ref} className="h-10" />}
          </div>
        </div>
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
