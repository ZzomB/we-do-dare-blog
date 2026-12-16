import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import '@mrjbk77/wedodare-header/style.css';
import { WedodareFooter, WedodareScripts } from '@mrjbk77/wedodare-header';
import { getWedodareNavConfig } from '@mrjbk77/wedodare-header/server';
import Header from '@/components/layouts/Header';
import Providers from './providers';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    template: '%s | WeDoDare',
    default: 'WeDoDare',
  },
  description: '나를 이루는 작은 도전들',
  keywords: ['challenges', 'dare', 'travel', 'medical', 'disease', 'sing', 'vocal'],
  authors: [{ name: 'Joo', url: 'https://github.com/ZzomB' }],
  creator: 'Joo',
  publisher: 'Joo',
  formatDetection: {
    email: false,
    telephone: false,
    address: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wedodare.com'),
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: 'WeDoDare',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'nFgS7btD68gcf1zu0nK_B6CNbTZrtDwAXnu0QoqFvAw',
  },
  other: {
    'google-adsense-account': 'ca-pub-9849199172217987',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const navConfig = await getWedodareNavConfig({ revalidate: 86400 });

  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <WedodareScripts activePath="/blog" navConfig={navConfig} />
        <Providers>
          <div className="flex min-h-screen flex-col">
            {/* Header 영역 */}
            <Header />

            {/* Main 영역 */}
            <main className="flex-1">{children}</main>

            {/* Footer 영역 */}
            <WedodareFooter lang="ko" />
          </div>
        </Providers>
      </body>
    </html>
  );
}
