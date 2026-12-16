'use client';

import { useState, useEffect } from 'react';
import { Share2 } from 'lucide-react';

export default function ShareButton() {
  const [mounted, setMounted] = useState(false);
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleShare = async () => {
    if (!mounted) return;

    const shareData = {
      title: document.title,
      url: window.location.href,
    };

    // navigator.share API가 브라우저에 존재하고 호출 가능할 때 실행
    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch (err: any) {
        // 사용자가 취소(AbortError)한 경우가 아니라면 클립보드 복사로 대체
        if (err.name !== 'AbortError') {
          copyToClipboard();
        }
      }
    } else {
      copyToClipboard();
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShowToast(true);
      
      // 2.5초 후 토스트 알림 닫기
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 2500);

      return () => clearTimeout(timer);
    } catch (err) {
      console.error('Failed to copy link: ', err);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleShare}
        className="text-muted-foreground hover:text-foreground inline-flex cursor-pointer items-center justify-center rounded-md p-1.5 transition-colors active:scale-95"
        aria-label="게시글 공유하기"
        title="공유하기"
      >
        <Share2 className="h-4 w-4" strokeWidth={1.8} />
      </button>

      {/* 복사 성공 토스트 알림 */}
      {showToast && (
        <div className="pointer-events-none fixed bottom-8 left-1/2 z-50 flex -translate-x-1/2 items-center justify-center">
          <div className="bg-foreground/90 text-background animate-in fade-in slide-in-from-bottom-3 rounded-full px-5 py-2.5 text-xs font-semibold shadow-lg transition-all duration-300">
            링크가 클립보드에 복사되었습니다!
          </div>
        </div>
      )}
    </>
  );
}
