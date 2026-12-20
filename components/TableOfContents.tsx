'use client';

import { useEffect, useState } from 'react';

interface TocEntry {
  value: string;
  depth: number;
  id?: string;
  children?: Array<TocEntry>;
}

interface TableOfContentsProps {
  toc: TocEntry[];
}

function TableOfContentsLink({
  item,
  activeId,
}: {
  item: TocEntry;
  activeId: string | null;
}) {
  const isActive = activeId === item.id;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (!item.id) return;

    const element = document.getElementById(item.id);
    if (element) {
      // 헤더 높이를 고려한 오프셋 계산
      const headerHeight = 56; // --header-height: 3.5rem = 56px
      const offset = headerHeight + 20; // 추가 여백

      // 현재 스크롤 위치와 요소 위치 계산
      const elementTop = element.getBoundingClientRect().top;
      const currentScrollY = window.scrollY || window.pageYOffset;
      const targetScrollY = currentScrollY + elementTop - offset;

      // 스크롤 실행
      window.scrollTo({
        top: Math.max(0, targetScrollY), // 음수 방지
        behavior: 'smooth',
      });

      // URL 해시 업데이트 (스크롤 후, 원본 ID 사용)
      setTimeout(() => {
        window.history.pushState(null, '', `#${item.id}`);
      }, 300);
    } else {
      // 요소가 아직 없으면 일반 앵커 링크 동작
      window.location.hash = item.id;
    }
  };

  return (
    <div className="space-y-2.5">
      <a
        href={`#${item.id}`}
        onClick={handleClick}
        className={`block cursor-pointer leading-snug transition-colors ${
          isActive
            ? 'text-primary font-semibold'
            : 'text-muted-foreground hover:text-foreground font-normal'
        }`}
      >
        {item.value}
      </a>
      {item.children && item.children.length > 0 && (
        <div className="space-y-2.5 pl-3">
          {item.children.map((subItem) => (
            <TableOfContentsLink
              key={subItem.id}
              item={subItem}
              activeId={activeId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TableOfContents({ toc }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    // 모든 헤딩 요소의 ID 수집 (재귀적으로)
    const collectIds = (items: TocEntry[]): string[] => {
      const ids: string[] = [];
      items.forEach((item) => {
        if (item.id) {
          ids.push(item.id);
        }
        if (item.children) {
          ids.push(...collectIds(item.children));
        }
      });
      return ids;
    };

    const headings = collectIds(toc).filter(Boolean);
    if (headings.length === 0) return;

    const headerHeight = 56;
    const viewportTop = headerHeight + 100;

    let observer: IntersectionObserver | null = null;
    let timeoutId: NodeJS.Timeout | null = null;
    let retryCount = 0;
    const maxRetries = 5;

    // IntersectionObserver 콜백에서 전달하는 entry.boundingClientRect를 사용하여
    // 동기식 getBoundingClientRect() 호출로 인한 강제 리플로우(Forced Reflow) 방지
    const visibleMap = new Map<string, number>();

    const init = () => {
      const elements: HTMLElement[] = [];
      for (const id of headings) {
        const el = document.getElementById(id);
        if (el) elements.push(el);
      }

      if (elements.length === 0) {
        retryCount++;
        if (retryCount < maxRetries) {
          timeoutId = setTimeout(init, 150);
        }
        return;
      }

      // 초기 기본 활성 헤딩 설정 (강제 리플로우 없이 첫 번째 헤딩으로 초기화)
      setActiveId((prev) => prev || headings[0]);

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const id = entry.target.id;
            if (!id) return;
            if (entry.isIntersecting) {
              visibleMap.set(id, entry.boundingClientRect.top);
            } else {
              visibleMap.delete(id);
            }
          });

          if (visibleMap.size > 0) {
            let closestId: string | null = null;
            let minDistance = Infinity;

            visibleMap.forEach((top, id) => {
              const distance = Math.abs(top - viewportTop);
              if (distance < minDistance) {
                minDistance = distance;
                closestId = id;
              }
            });

            if (closestId) {
              setActiveId(closestId);
            }
          }
        },
        {
          rootMargin: `-${headerHeight + 20}px 0px -65% 0px`,
          threshold: [0, 1],
        }
      );

      elements.forEach((el) => observer!.observe(el));
    };

    timeoutId = setTimeout(init, 0);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (observer) observer.disconnect();
    };
  }, [toc]);

  return (
    <nav className="space-y-2.5 text-sm">
      {toc.map((item) => (
        <TableOfContentsLink key={item.id} item={item} activeId={activeId} />
      ))}
    </nav>
  );
}
