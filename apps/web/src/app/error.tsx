'use client';

import Link from 'next/link';
import { Button, buttonClasses } from '@/components/ui/button';

/** Last-resort error screen. Never shows the error itself: messages can carry internal details. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <div role="alert">
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p className="mt-3 text-ink-muted">
          This page couldn’t be shown. If you were saving something, check whether it was saved
          before trying again.
        </p>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <Link href="/" className={buttonClasses('secondary')}>
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
