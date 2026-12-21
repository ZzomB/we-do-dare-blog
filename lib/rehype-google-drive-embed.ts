/**
 * Google Drive / YouTube embed 링크를 이미지 또는 동영상으로 변환하는 rehype 플러그인
 */
import { visit } from 'unist-util-visit';

interface DriveFileInfo {
  mediaType: 'image' | 'video';
  title?: string;
}

const driveInfoCache = new Map<string, DriveFileInfo>();

// Google Drive 파일 ID 추출
function extractGoogleDriveFileId(url: string): string | null {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// YouTube 비디오 ID 추출
function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]+)/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]+)/,
    /youtu\.be\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/v\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function isGoogleDriveUrl(url: string): boolean {
  return (
    url.includes('drive.google.com') ||
    url.includes('docs.google.com') ||
    url.includes('lh3.googleusercontent.com')
  );
}

function isYouTubeUrl(url: string): boolean {
  return url.includes('youtube.com') || url.includes('youtu.be');
}

function extractTextFromNode(node: any): string {
  if (!node) return '';
  if (node.type === 'text') return node.value || '';
  if (Array.isArray(node.children)) {
    return node.children.map(extractTextFromNode).join('').trim();
  }
  return '';
}

function getCleanLabel(rawText: string, fallback: string): string {
  const trimmed = rawText.trim();
  if (
    !trimmed ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed === 'embed' ||
    trimmed === 'bookmark' ||
    trimmed === 'video' ||
    trimmed === 'image'
  ) {
    return fallback;
  }
  return trimmed;
}

const IMAGE_EXT_REGEX = /\.(jpe?g|png|gif|webp|avif|heic|heif|bmp|svg)(\?.*)?$/i;
const VIDEO_EXT_REGEX = /\.(mp4|mov|webm|avi|mkv|m4v|wmv|flv)(\?.*)?$/i;

async function detectGoogleDriveFileInfo(
  fileId: string,
  href: string,
  linkText: string
): Promise<DriveFileInfo> {
  // 1. URL 또는 링크 텍스트 기반 빠른 판별
  if (
    href.includes('drive.google.com/thumbnail') ||
    href.includes('lh3.googleusercontent.com') ||
    IMAGE_EXT_REGEX.test(href) ||
    IMAGE_EXT_REGEX.test(linkText)
  ) {
    return {
      mediaType: 'image',
      title: getCleanLabel(linkText, '블로그 본문 이미지'),
    };
  }

  if (VIDEO_EXT_REGEX.test(href) || VIDEO_EXT_REGEX.test(linkText) || linkText.trim() === 'video') {
    return {
      mediaType: 'video',
      title: getCleanLabel(linkText, 'Google Drive 동영상 플레이어'),
    };
  }

  const cached = driveInfoCache.get(fileId);
  if (cached) {
    return cached;
  }

  // 2. 서버 사이드에서 Google Drive 파일 메타데이터(og:type, og:title) 확인
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(`https://drive.google.com/file/d/${fileId}/view`, {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      },
      signal: controller.signal,
      next: { revalidate: 86400 },
    } as RequestInit);

    clearTimeout(timeoutId);

    if (response.ok) {
      const html = await response.text();

      const ogTypeMatch =
        html.match(/<meta\s+property=["']og:type["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:type["']/i);
      const ogTitleMatch =
        html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:title["']/i);

      const ogType = ogTypeMatch?.[1]?.toLowerCase() || '';
      const ogTitle = ogTitleMatch?.[1]?.trim() || '';
      const cleanTitle = ogTitle.replace(/\.[a-zA-Z0-9]{2,5}$/, '').trim();

      const isVideo =
        ogType.includes('video') ||
        VIDEO_EXT_REGEX.test(ogTitle) ||
        html.includes('"mimeType":"video/') ||
        html.includes('og:video');

      const isImage =
        !isVideo &&
        (IMAGE_EXT_REGEX.test(ogTitle) ||
          html.includes('"mimeType":"image/') ||
          ogType === 'article');

      if (isImage) {
        const info: DriveFileInfo = {
          mediaType: 'image',
          title: getCleanLabel(linkText, cleanTitle || '블로그 본문 이미지'),
        };
        driveInfoCache.set(fileId, info);
        return info;
      }

      if (isVideo) {
        const info: DriveFileInfo = {
          mediaType: 'video',
          title: getCleanLabel(linkText, cleanTitle || 'Google Drive 동영상 플레이어'),
        };
        driveInfoCache.set(fileId, info);
        return info;
      }
    }
  } catch {
    // 네트워크 제한이나 타임아웃 발생 시 기본 폴백 사용
  }

  return {
    mediaType: 'video',
    title: getCleanLabel(linkText, 'Google Drive 미디어 콘텐츠'),
  };
}

export interface RehypeGoogleDriveEmbedOptions {
  postTitle?: string;
}

const RAW_FILENAME_ALT_REGEX =
  /^((?=.*\d)[a-zA-Z0-9_-]{20,}|IMG[_-]?\d+|DSC[_-]?\d+|PXL[_-]?\d+|Screenshot.*|KakaoTalk.*|image|photo|picture)(\.[a-zA-Z0-9]{2,5})?$/i;

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function isUninformativeAlt(alt: string): boolean {
  const trimmed = normalizeWhitespace(alt);
  if (!trimmed) return true;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed === 'image' ||
    trimmed === 'embed' ||
    trimmed === '블로그 본문 이미지'
  ) {
    return true;
  }
  if (IMAGE_EXT_REGEX.test(trimmed)) {
    // 확장자가 그대로 붙은 파일명 형태(예: 1z758c_...jpg, 1-1 before.jpg)는 의미 있는 alt로 대체
    return true;
  }
  return RAW_FILENAME_ALT_REGEX.test(trimmed);
}

function buildDescriptiveAlt(rawAlt: string, postTitle: string | undefined, imageIndex: number): string {
  const normalizedAlt = normalizeWhitespace(rawAlt);
  if (!isUninformativeAlt(normalizedAlt)) {
    return normalizedAlt;
  }
  const cleanTitle = postTitle ? normalizeWhitespace(postTitle) : '';
  const order = imageIndex + 1;
  return cleanTitle ? `${cleanTitle} - 본문 이미지 ${order}` : `블로그 본문 이미지 ${order}`;
}

function createImageNode(fileId: string, altText: string, imageIndex: number, postTitle?: string) {
  const isEager = imageIndex < 2;
  const imgProperties: Record<string, any> = {
    src: `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`,
    alt: buildDescriptiveAlt(altText, postTitle, imageIndex),
    loading: isEager ? 'eager' : 'lazy',
    decoding: 'async',
    className: ['rounded-lg', 'w-full', 'h-auto'],
    style: 'max-width: 100%; height: auto;',
  };
  if (imageIndex === 0) {
    imgProperties.fetchPriority = 'high';
  }
  return {
    type: 'element',
    tagName: 'div',
    properties: {
      className: ['google-drive-image', 'my-4'],
    },
    children: [
      {
        type: 'element',
        tagName: 'img',
        properties: imgProperties,
        children: [],
      },
    ],
  };
}

function createIframeNode(src: string, className: string, title: string) {
  return {
    type: 'element',
    tagName: 'div',
    properties: {
      className: [className, 'my-4'],
    },
    children: [
      {
        type: 'element',
        tagName: 'iframe',
        properties: {
          src,
          title,
          loading: 'lazy',
          width: '100%',
          height: '480',
          allow: 'autoplay; encrypted-media',
          allowFullScreen: true,
          frameBorder: '0',
          className: ['rounded-lg', 'w-full', 'aspect-video'],
          style: 'max-width: 100%;',
        },
        children: [],
      },
    ],
  };
}

async function getEmbedNode(
  href: string,
  linkText: string,
  imageIndex: number,
  postTitle?: string
): Promise<any | null> {
  if (isGoogleDriveUrl(href)) {
    const fileId = extractGoogleDriveFileId(href);
    if (fileId) {
      const info = await detectGoogleDriveFileInfo(fileId, href, linkText);
      if (info.mediaType === 'image') {
        return createImageNode(fileId, info.title || '', imageIndex, postTitle);
      }
      return createIframeNode(
        `https://drive.google.com/file/d/${fileId}/preview`,
        'google-drive-embed',
        info.title || 'Google Drive 동영상 플레이어'
      );
    }
  }

  if (isYouTubeUrl(href)) {
    const videoId = extractYouTubeVideoId(href);
    if (videoId) {
      const title = getCleanLabel(linkText, 'YouTube 동영상 플레이어');
      return createIframeNode(
        `https://www.youtube.com/embed/${videoId}`,
        'youtube-embed',
        title
      );
    }
  }

  return null;
}

export default function rehypeGoogleDriveEmbed(options?: RehypeGoogleDriveEmbedOptions) {
  const postTitle = options?.postTitle?.trim() || undefined;

  return async (tree: any) => {
    let bodyImageIndex = 0;

    const replacements: Array<{
      parent: any;
      index: number;
      href: string;
      linkText: string;
      imageOrder: number;
    }> = [];

    visit(tree, 'element', (node: any, index: number | undefined, parent: any) => {
      if (!parent || typeof index !== 'number') return;

      // p 태그 안에 링크 하나만 있는 경우 p 태그 자체를 교체
      if (node.tagName === 'p' && node.children?.length === 1) {
        const child = node.children[0];
        if (child.tagName === 'a' && child.properties?.href) {
          const href = String(child.properties.href);
          if (isGoogleDriveUrl(href) || isYouTubeUrl(href)) {
            const order = isGoogleDriveUrl(href) ? bodyImageIndex++ : 0;
            replacements.push({
              parent,
              index,
              href,
              linkText: extractTextFromNode(child),
              imageOrder: order,
            });
            return;
          }
        }
      }

      // 일반 a 태그
      if (node.tagName === 'a' && node.properties?.href) {
        const href = String(node.properties.href);
        if (isGoogleDriveUrl(href) || isYouTubeUrl(href)) {
          const order = isGoogleDriveUrl(href) ? bodyImageIndex++ : 0;
          replacements.push({
            parent,
            index,
            href,
            linkText: extractTextFromNode(node),
            imageOrder: order,
          });
        } else {
          // 일반 외부 링크는 새 탭에서 열리도록 설정
          node.properties.target = '_blank';
          node.properties.rel = 'noopener noreferrer';
        }
      }

      // 마크다운 img 태그: Google Drive 썸네일 변환, 상단 2장 eager 로딩, 의미 있는 alt 보강
      if (node.tagName === 'img' && node.properties?.src) {
        const currentOrder = bodyImageIndex++;
        const src = String(node.properties.src);
        if (isGoogleDriveUrl(src)) {
          const fileId = extractGoogleDriveFileId(src);
          if (fileId && !src.includes('/thumbnail')) {
            node.properties.src = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`;
          }
        }
        const currentAlt = typeof node.properties.alt === 'string' ? node.properties.alt : '';
        node.properties.alt = buildDescriptiveAlt(currentAlt, postTitle, currentOrder);
        node.properties.loading = currentOrder < 2 ? 'eager' : 'lazy';
        node.properties.decoding = node.properties.decoding || 'async';
        if (currentOrder === 0) {
          node.properties.fetchPriority = 'high';
        }
      }
    });

    if (replacements.length > 0) {
      await Promise.all(
        replacements.map(async (item) => {
          const embedNode = await getEmbedNode(item.href, item.linkText, item.imageOrder, postTitle);
          if (embedNode) {
            item.parent.children[item.index] = embedNode;
          }
        })
      );
    }
  };
}
