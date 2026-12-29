import { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wedodare.com').replace(/\/$/, '');
  const sitemapUrl = `${baseUrl}/sitemap.xml`;

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/blog/api/', '/blog/admin/', '/blog?*'],
    },
    sitemap: sitemapUrl,
  };
}
