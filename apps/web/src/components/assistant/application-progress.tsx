import Link from 'next/link';
import type { OwnDashboard } from '@/lib/assistants';

export const APPLICATION_PARTS = [
  { key: 'profile', label: 'Public profile' },
  { key: 'services', label: 'Cities and tasks' },
  { key: 'availability', label: 'Preferred times' },
  { key: 'private', label: 'Legal name (private)' },
] as const;

export type PartKey = (typeof APPLICATION_PARTS)[number]['key'] | 'submit';

const isDone = (dash: OwnDashboard, key: string) =>
  dash.onboarding.steps.some((s) => s.key === key && s.done);

/** The first part still to do; `submit` once all four are ready. */
export function firstOpenPart(dash: OwnDashboard): PartKey {
  return APPLICATION_PARTS.find((p) => !isDone(dash, p.key))?.key ?? 'submit';
}

function Marker({ state, n }: { state: 'done' | 'current' | 'todo'; n: number }) {
  const look = {
    done: 'bg-brand-600 text-white',
    current: 'bg-accent text-ink',
    todo: 'border-2 border-control text-ink',
  }[state];
  return (
    <span
      aria-hidden="true"
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${look}`}
    >
      {state === 'done' ? '✓' : n}
    </span>
  );
}

/** The rail while drafting: the applicant's own parts, then what Qyou does. */
export function DraftRail({
  dash,
  current,
  emailVerified,
}: {
  dash: OwnDashboard;
  current: PartKey;
  emailVerified: boolean;
}) {
  const ready = APPLICATION_PARTS.filter((p) => isDone(dash, p.key)).length;
  const items = [...APPLICATION_PARTS, { key: 'submit' as const, label: 'Check and submit' }];
  return (
    <nav aria-label="Application progress" className="rounded-card bg-canvas p-5">
      <p className="font-display text-lg font-bold">Your application</p>
      <p className="text-sm text-ink-muted">
        {ready} of {APPLICATION_PARTS.length} parts ready
      </p>
      <p className="mt-3 flex items-center gap-3 text-sm">
        <Marker state={emailVerified ? 'done' : 'todo'} n={0} />
        {emailVerified ? 'Email verified' : 'Email not verified yet'}
      </p>
      <ol className="mt-1">
        {items.map((part, i) => {
          const done = part.key !== 'submit' && isDone(dash, part.key);
          const active = current === part.key;
          return (
            <li key={part.key}>
              <Link
                href={`/assistant?step=${part.key}`}
                aria-current={active ? 'step' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl text-sm ${active ? '-mx-2 bg-surface px-2 font-bold' : ''}`}
              >
                <Marker state={active ? 'current' : done ? 'done' : 'todo'} n={i + 1} />
                <span>
                  {part.label}
                  {part.key !== 'submit' ? (
                    <span className="sr-only">{done ? ', ready' : ', not ready yet'}</span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm font-semibold">Then Qyou’s part</p>
      <ul className="mt-1 space-y-1 text-sm text-ink-muted">
        <li>Manual identity review</li>
        <li>Approval decision</li>
      </ul>
    </nav>
  );
}

const identityText: Record<string, string> = {
  PENDING: 'A person at Qyou reviews your identity. Qyou stores the outcome, not your documents.',
  PASSED: 'Passed. Qyou stores the outcome, not your documents.',
  FAILED: 'Not passed.',
  INCONCLUSIVE: 'No clear result yet.',
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'long', timeZone: 'Africa/Lagos' }).format(
    new Date(iso),
  );
}

/**
 * After submitting and before approval: where the application is, in order. It states only what the
 * API reports: no estimated times and no promise of how the reviewer will get in touch.
 */
export function ReviewTimeline({
  dash,
  emailVerified,
}: {
  dash: OwnDashboard;
  emailVerified: boolean;
}) {
  const application = dash.application!;
  const identity = dash.onboarding.steps.find((s) => s.key === 'identity');
  const outcome = identity?.done ? 'PASSED' : (identity?.detail ?? 'PENDING');
  const decided = ['REJECTED', 'SUSPENDED'].includes(application.status);

  const steps = [
    { title: 'Email verified', body: null, done: emailVerified },
    {
      title: 'Submitted',
      body: application.submittedAt ? formatDate(application.submittedAt) : null,
      done: Boolean(application.submittedAt),
    },
    {
      title: 'Manual identity review',
      body: identityText[outcome] ?? identityText.PENDING!,
      done: outcome === 'PASSED',
    },
    {
      title: 'Decision',
      body: decided
        ? application.status === 'REJECTED'
          ? 'Not approved.'
          : 'Suspended.'
        : 'Approval, changes requested, or not approved, with a reason.',
      done: decided,
    },
  ];
  const current = steps.findIndex((s) => !s.done);

  return (
    <ol aria-label="Review progress">
      {steps.map((step, i) => (
        <li
          key={step.title}
          aria-current={i === current ? 'step' : undefined}
          className="relative flex gap-4 pb-6 last:pb-0"
        >
          {i < steps.length - 1 ? (
            <span
              aria-hidden="true"
              className={`absolute left-[0.82rem] top-7 bottom-0 w-0.5 ${step.done ? 'bg-brand-600' : 'bg-disabled'}`}
            />
          ) : null}
          <Marker state={step.done ? 'done' : i === current ? 'current' : 'todo'} n={i + 1} />
          <div>
            <p className="font-bold">
              {step.title}
              <span className="sr-only">{step.done ? ', complete' : ', not complete'}</span>
            </p>
            {step.body ? <p className="text-sm text-ink-muted">{step.body}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
