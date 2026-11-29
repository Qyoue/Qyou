import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonClasses } from '../ui/button';
import { RetryButton } from './retry-button';

/** Honest empty state: says what is true ("nothing here yet") and what the person can do next. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: { href: string; label: string };
}) {
  return (
    <div className="rounded-card bg-canvas px-6 py-10 text-center">
      <p className="font-display text-xl font-bold">{title}</p>
      <div className="mx-auto mt-2 max-w-md text-ink-muted">{children}</div>
      {action ? (
        <Link href={action.href} className={`${buttonClasses('primary', 'sm')} mt-6`}>
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function UnavailableState({ what }: { what: string }) {
  return (
    <div role="alert" className="rounded-card border border-danger px-6 py-8 text-center">
      <p className="font-semibold text-danger">We couldn’t load {what} right now.</p>
      <p className="mt-1 mb-4 text-sm text-ink-muted">
        This is on our side. Please try again in a moment.
      </p>
      <RetryButton />
    </div>
  );
}
