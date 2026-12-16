import { Skeleton } from '@/components/ui/skeleton';

export default function PostNavigationSkeleton() {
  return (
    <div className="my-10 border-y border-border py-7">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4">
        {/* 이전 글 스켈레톤 */}
        <div className="min-w-0 space-y-1.5">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-4 w-32 max-w-[85%]" />
        </div>

        {/* 중앙 공유 아이콘 자리 */}
        <div className="shrink-0 px-1">
          <Skeleton className="h-7 w-7 rounded-md" />
        </div>

        {/* 다음 글 스켈레톤 */}
        <div className="flex min-w-0 flex-col items-end space-y-1.5">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-4 w-32 max-w-[85%]" />
        </div>
      </div>
    </div>
  );
}
