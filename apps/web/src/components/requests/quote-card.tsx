import Link from 'next/link';
import { formatNaira, type OwnerQuote } from '@/lib/requests';
import { Alert } from '../ui/alert';
import { Avatar } from '../ui/avatar';
import { SelectQuoteButton } from './quote-actions';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "March 2026" from "2026-03"; formatted in UTC because it is a calendar month. */
export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat('en-NG', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00Z`));
}

/**
 * One quote, laid out for comparison: who, what Qyou has checked, where and when, and the price.
 * Everything shown comes from the assistant's public profile; there are no ratings or job counts
 * because Qyou has no such data.
 */
export function QuoteCard({
  quote,
  requestId,
  taskName,
  acceptingQuotes,
}: {
  quote: OwnerQuote;
  requestId: string;
  taskName: string;
  acceptingQuotes: boolean;
}) {
  const { assistant } = quote;
  const profile = assistant.profile;
  const selectable = quote.selectable && acceptingQuotes;
  const times = profile?.availability.windows
    .map((w) => `${DAYS[w.dayOfWeek]} ${w.start}–${w.end}`)
    .join(', ');
  const headingId = `quote-${quote.id}`;

  return (
    <article
      aria-labelledby={headingId}
      className="rounded-card border border-line bg-surface p-5 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={assistant.displayName} />
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="text-lg font-bold">
            {assistant.displayName}
          </h3>
          {assistant.slug ? (
            <Link
              href={`/assistants/${assistant.slug}`}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 underline underline-offset-2"
            >
              View profile<span className="sr-only"> of {assistant.displayName}</span>
            </Link>
          ) : null}
        </div>
        <p className="text-right">
          <span className="block font-display text-3xl font-bold">
            {formatNaira(quote.amountKobo)}
          </span>
          <span className="text-sm text-ink-muted">Quoted price</span>
        </p>
      </div>

      {quote.message ? <p className="mt-3 whitespace-pre-line">{quote.message}</p> : null}

      <dl className="mt-4 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[8rem_1fr]">
        {profile ? (
          <>
            <dt className="text-ink-muted">Offers</dt>
            <dd className="mb-2 sm:mb-0">{taskName}</dd>
            <dt className="text-ink-muted">Serves</dt>
            <dd className="mb-2 sm:mb-0">{profile.cities.join(', ')}</dd>
          </>
        ) : null}
        <dt className="text-ink-muted">Speaks</dt>
        <dd className="mb-2 sm:mb-0">{assistant.languages.map((l) => l.name).join(', ')}</dd>
        {profile && times ? (
          <>
            <dt className="text-ink-muted">Preferred times</dt>
            <dd>
              {times} <span className="text-ink-muted">(not a guarantee)</span>
            </dd>
          </>
        ) : null}
      </dl>

      {profile ? (
        <ul aria-label="What Qyou has checked" className="mt-4 flex flex-wrap gap-2 text-sm">
          {profile.verification.email ? (
            <li className="rounded-full bg-canvas px-3 py-1 font-semibold">✓ Email verified</li>
          ) : null}
          <li className="rounded-full bg-canvas px-3 py-1 font-semibold">
            ✓ Identity: {profile.verification.identity}
          </li>
          {profile.memberSince ? (
            <li className="rounded-full bg-canvas px-3 py-1 font-semibold">
              Approved {formatMonth(profile.memberSince)}
            </li>
          ) : null}
        </ul>
      ) : null}

      <div className="mt-4">
        {selectable ? (
          <SelectQuoteButton requestId={requestId} quote={quote} />
        ) : (
          <Alert tone="info">
            {acceptingQuotes
              ? 'This assistant can’t take this job right now, so this quote can’t be chosen.'
              : 'This request is no longer accepting decisions.'}
          </Alert>
        )}
      </div>
    </article>
  );
}
