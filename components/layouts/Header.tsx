import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export default function Header() {
  return (
    <header className="bg-background/85 sticky top-0 z-50 border-b border-border/80 backdrop-blur-md">
      <div className="mx-auto flex h-[var(--header-height)] max-w-4xl items-center px-4 sm:px-6">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center justify-start gap-2.5">
            <a
              href="https://www.wedodare.com"
              className="flex items-center transition-transform duration-200 hover:scale-105"
              title="WeDoDare 메인 홈페이지로 이동"
            >
              <Image
                src="/blog/logo-light.png"
                alt="WeDoDare Logo"
                width={26}
                height={26}
                className="rounded-md object-contain filter transition-all duration-300 dark:invert"
              />
            </a>
            <Link
              href="/"
              className="text-base font-bold tracking-tight transition-colors hover:text-primary"
            >
              WeDoDare Blog
            </Link>
          </div>
          <div className="flex items-center justify-end gap-4">
            <nav className="mr-1 flex items-center gap-4 text-sm">
              <Link
                href="/"
                className="text-foreground/90 font-medium transition-colors hover:text-primary"
              >
                홈
              </Link>
              <a
                href="/about"
                className="text-muted-foreground font-medium transition-colors hover:text-primary"
              >
                소개
              </a>
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
