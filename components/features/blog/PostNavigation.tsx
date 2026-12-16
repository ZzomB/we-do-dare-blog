import Link from 'next/link';
import { getPublishedPosts } from '@/lib/notion';
import ShareButton from '@/components/ShareButton';

interface PostNavigationProps {
  currentSlug: string;
}

export default async function PostNavigation({ currentSlug }: PostNavigationProps) {
  // 전체 공개 포스트 목록 조회 (unstable_cache로 캐시되어 즉시 반환됨)
  const { posts } = await getPublishedPosts({ pageSize: 100 });
  
  // noindex 태그가 붙은 글은 이전/다음 글 탐색에서 제외
  const validPosts = posts.filter((p) => !p.tags?.includes('noindex'));

  const currentIndex = validPosts.findIndex((p) => p.slug === currentSlug);

  // posts는 최신순(내림차순) 정렬:
  // currentIndex보다 인덱스가 크면 '이전 글 (더 과거 글)'
  // currentIndex보다 인덱스가 작으면 '다음 글 (더 최신 글)'
  const prevPost =
    currentIndex >= 0 && currentIndex < validPosts.length - 1
      ? validPosts[currentIndex + 1]
      : null;
  const nextPost =
    currentIndex > 0 ? validPosts[currentIndex - 1] : null;

  return (
    <nav aria-label="이전글 및 다음글 탐색" className="my-10 border-y border-border py-7">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4">
        {/* 이전 글 (과거 글) */}
        <div className="min-w-0">
          {prevPost ? (
            <Link
              href={`/${prevPost.slug}`}
              className="group block max-w-full transition-colors"
              title={`이전 글: ${prevPost.title}`}
            >
              <span className="text-muted-foreground block text-xs">← 이전 글</span>
              <span className="text-foreground mt-0.5 block truncate text-xs font-semibold decoration-1 underline-offset-4 group-hover:underline sm:text-sm">
                {prevPost.title}
              </span>
            </Link>
          ) : (
            <span className="text-muted-foreground/45 select-none text-xs">
              첫 번째 글입니다
            </span>
          )}
        </div>

        {/* 중앙 공유 아이콘 */}
        <div className="shrink-0 px-1">
          <ShareButton />
        </div>

        {/* 다음 글 (최신 글) */}
        <div className="min-w-0 text-right">
          {nextPost ? (
            <Link
              href={`/${nextPost.slug}`}
              className="group block max-w-full transition-colors"
              title={`다음 글: ${nextPost.title}`}
            >
              <span className="text-muted-foreground block text-xs">다음 글 →</span>
              <span className="text-foreground mt-0.5 block truncate text-xs font-semibold decoration-1 underline-offset-4 group-hover:underline sm:text-sm">
                {nextPost.title}
              </span>
            </Link>
          ) : (
            <span className="text-muted-foreground/45 select-none text-xs">
              마지막 글입니다
            </span>
          )}
        </div>
      </div>
    </nav>
  );
}
