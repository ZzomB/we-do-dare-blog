import { getPublishedPosts } from '@/lib/notion';
import { NextResponse } from 'next/server';

export const dynamic = 'force-static';

export async function GET() {
  const response = await getPublishedPosts({ pageSize: 100, sort: 'latest' });

  return NextResponse.json(response, {
    headers: {
      'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
