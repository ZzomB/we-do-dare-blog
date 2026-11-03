'use client';

import { useEffect } from 'react';

/**
 * 클라이언트 사이드에서 헤딩 요소의 ID에서 'user-content-' 접두사를 제거하는 컴포넌트
 * 
 * 서버 사이드 플러그인이 제대로 작동하지 않는 경우를 대비한 백업 처리
 */
export default function RemoveUserContentPrefix() {
  useEffect(() => {
    // 'user-content-' 접두사가 남아있는 헤딩만 선택하여 불필요한 DOM 변경 및 리플로우 방지
    const headings = document.querySelectorAll(
      'h1[id^="user-content-"], h2[id^="user-content-"], h3[id^="user-content-"], h4[id^="user-content-"], h5[id^="user-content-"], h6[id^="user-content-"]'
    );

    headings.forEach((heading) => {
      const id = heading.getAttribute('id');
      if (id && id.startsWith('user-content-')) {
        heading.setAttribute('id', id.replace(/^user-content-/, ''));
      }
    });
  }, []);

  return null;
}
