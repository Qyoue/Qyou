import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Figtree } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/site-header';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Qyou — get your time back', template: '%s · Qyou' },
  description: 'Hire trusted people to wait in line or run eligible errands for you.',
};

// Downloaded at build time and served from this origin, so the CSP stays `font-src 'self'`.
const figtree = Figtree({ subsets: ['latin', 'latin-ext'], variable: '--font-figtree' });
const bricolage = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-bricolage',
});

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-NG" className={`${figtree.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-3 focus:font-semibold focus:shadow-card"
        >
          Skip to content
        </a>
        <SiteHeader />
        <div id="content" tabIndex={-1} className="outline-none">
          {children}
        </div>
        <footer className="border-t border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-3 px-4 py-6 text-sm text-ink-muted sm:px-6">
            <Link href="/status" className="underline underline-offset-2">
              System status
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
