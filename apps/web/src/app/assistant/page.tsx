import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  APPLICATION_PARTS,
  DraftRail,
  firstOpenPart,
  ReviewTimeline,
  type PartKey,
} from '@/components/assistant/application-progress';
import { AvailabilityForm } from '@/components/assistant/availability-form';
import { PrivateDetailsForm } from '@/components/assistant/private-details-form';
import { ProfileForm } from '@/components/assistant/profile-form';
import { Section } from '@/components/assistant/section';
import { ServicesForm } from '@/components/assistant/services-form';
import { StartApplication } from '@/components/assistant/start-application';
import { StatusBanner } from '@/components/assistant/status-banner';
import { SubmitPanel } from '@/components/assistant/submit-panel';
import { UnavailableState } from '@/components/catalog/states';
import { Alert } from '@/components/ui/alert';
import { buttonClasses } from '@/components/ui/button';
import type { OwnDashboard } from '@/lib/assistants';
import { loadCatalog, type CatalogTree } from '@/lib/catalog-tree';
import { apiAuthed } from '@/lib/server-api';
import { getSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Become an assistant' };

const COPY: Record<PartKey, { title: string; description: string }> = {
  profile: {
    title: 'Tell customers about you',
    description: 'This part is public once you’re approved.',
  },
  services: {
    title: 'Where and how can you help?',
    description: 'Public. Customers see your cities and tasks on your profile.',
  },
  availability: {
    title: 'When do you prefer to work?',
    description: 'Public. These are preferences, not a promise of work.',
  },
  private: {
    title: 'Your legal name',
    description: 'Private. It is used for the identity review.',
  },
  submit: { title: 'Check and submit', description: 'Send your application for review.' },
};

function Part({
  part,
  dash,
  catalog,
  nextHref,
}: {
  part: Exclude<PartKey, 'submit'>;
  dash: OwnDashboard;
  catalog: CatalogTree | null;
  nextHref?: string;
}) {
  const profile = dash.profile!;
  const scope = dash.application!.editScope;
  const locked = scope === 'none';
  if (part === 'profile')
    return (
      <ProfileForm
        key={profile.bio + profile.displayName + profile.languages.join()}
        profile={profile}
        editScope={scope}
        nextHref={nextHref}
      />
    );
  if (part === 'services')
    return catalog && dash.services ? (
      <ServicesForm
        key={
          dash.services.tasks.map((t) => t.id).join() + dash.services.cities.map((c) => c.id).join()
        }
        catalog={catalog}
        current={dash.services}
        locked={locked}
        nextHref={nextHref}
      />
    ) : (
      <UnavailableState what="the list of cities and tasks" />
    );
  if (part === 'availability')
    return dash.availability ? (
      <AvailabilityForm
        key={JSON.stringify(dash.availability.windows) + (dash.availability.note ?? '')}
        current={dash.availability}
        locked={locked}
        nextHref={nextHref}
      />
    ) : null;
  return dash.private ? (
    <PrivateDetailsForm
      key={dash.private.legalName ?? ''}
      details={dash.private}
      editScope={scope}
      nextHref={nextHref}
    />
  ) : null;
}

export default async function AssistantDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  const session = await getSession();
  if (session.state === 'anonymous') redirect('/login?next=/assistant');
  if (session.state === 'unavailable')
    return (
      <main className="mx-auto max-w-3xl px-4 py-14">
        <UnavailableState what="your account" />
      </main>
    );
  const user = session.user;

  const result = await apiAuthed<OwnDashboard>('/assistants/me');
  if (result.status === 'unauthenticated') redirect('/login?next=/assistant');
  if (result.status !== 'ok')
    return (
      <main className="mx-auto max-w-3xl px-4 py-14">
        <UnavailableState what="your application" />
      </main>
    );
  const dash = result.data;

  if (!dash.onboarding.canApply) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <Alert tone="info">
          This type of account can’t apply to be an assistant. Each Qyou account has a single role.
        </Alert>
      </main>
    );
  }

  if (!dash.application || !dash.profile) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold">Become a Qyou assistant</h1>
        <p className="mt-2 text-ink-muted">
          Help people get their time back by holding their place in line or running eligible
          errands.
        </p>
        <div className="mt-6 rounded-card bg-canvas p-6">
          <h2 className="text-xl font-bold">What we require</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-muted">
            <li>A verified email address.</li>
            <li>
              A manual identity review by the Qyou team. We record the outcome only; we never store
              your ID documents.
            </li>
            <li>
              Approval by an administrator. A complete profile on its own never grants access.
            </li>
            <li>
              Only tasks that can legitimately be delegated. Anything that needs you in person, or
              someone else’s credentials, isn’t allowed.
            </li>
          </ul>
        </div>
        <div className="mt-6">
          <StartApplication emailVerified={user.emailVerified} />
        </div>
      </main>
    );
  }

  const { application, profile } = dash;
  const raw = (await searchParams).step;
  const wanted = [...APPLICATION_PARTS.map((p) => p.key), 'submit'].find((k) => k === raw) as
    PartKey | undefined;

  const banner = <StatusBanner status={application.status} reason={application.statusReason} />;

  // ── drafting: one part at a time ──────────────────────────────────────────
  if (application.status === 'DRAFT' || application.status === 'CHANGES_REQUESTED') {
    const part = wanted ?? firstOpenPart(dash);
    const order: PartKey[] = [...APPLICATION_PARTS.map((p) => p.key), 'submit'];
    const index = order.indexOf(part);
    const previous = order[index - 1];
    const catalog = part === 'services' ? await loadCatalog() : null;
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-bold">Assistant application</h1>
        {application.status === 'CHANGES_REQUESTED' ? <div className="mt-4">{banner}</div> : null}
        {!user.emailVerified ? (
          <div className="mt-4 rounded-card bg-warning-bg p-4">
            <p className="font-bold text-warning">Verify your email to submit</p>
            <p className="text-sm">
              <Link href="/account" className="font-semibold underline underline-offset-2">
                Open your account
              </Link>{' '}
              to send a new link.
            </p>
          </div>
        ) : null}
        <div className="mt-6 grid gap-8 lg:grid-cols-[17rem_1fr] lg:items-start">
          <DraftRail dash={dash} current={part} emailVerified={user.emailVerified} />
          <div className="min-w-0">
            <h2 className="text-2xl font-bold">{COPY[part].title}</h2>
            <p className="mt-1 mb-5 text-ink-muted">{COPY[part].description}</p>
            {part === 'submit' ? (
              <SubmitPanel application={application} emailVerified={user.emailVerified} />
            ) : (
              <Part
                part={part}
                dash={dash}
                catalog={catalog}
                nextHref={`/assistant?step=${order[index + 1]}`}
              />
            )}
            {previous ? (
              <p className="mt-6 border-t border-line pt-4">
                <Link href={`/assistant?step=${previous}`} className={buttonClasses('ghost', 'sm')}>
                  ← Back to the previous part
                </Link>
              </p>
            ) : null}
          </div>
        </div>
      </main>
    );
  }

  // ── submitted, under review, not approved or suspended: where it stands ─────
  if (application.status !== 'APPROVED') {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-bold">Assistant application</h1>
        <div className="mt-4">{banner}</div>
        <div className="mt-8">
          <ReviewTimeline dash={dash} emailVerified={user.emailVerified} />
        </div>
        <p className="mt-6 rounded-card bg-canvas p-4 text-sm">
          Your profile isn’t public. Editing is paused while your application is in this status.
        </p>
      </main>
    );
  }

  // ── approved: the dashboard ───────────────────────────────────────────────
  const catalog = await loadCatalog();
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold">Your assistant profile</h1>
      <div className="mt-4">{banner}</div>
      {profile.publicUrl ? (
        <p className="mt-4">
          <Link href={profile.publicUrl} className={buttonClasses('secondary', 'sm')}>
            View my public profile
          </Link>
        </p>
      ) : null}

      <div className="mt-8 space-y-6">
        <Section id="eligibility" title="Quoting on requests">
          {dash.eligibility.eligibleForPaidJobs ? (
            <div className="space-y-3">
              <p className="flex items-center gap-2 font-semibold text-success">
                <span aria-hidden="true">✓</span> You meet every requirement to quote on requests.
              </p>
              <p className="flex flex-wrap gap-3">
                <Link href="/assistant/requests" className={buttonClasses('primary', 'sm')}>
                  Open requests
                </Link>
                <Link href="/assistant/quotes" className={buttonClasses('secondary', 'sm')}>
                  My quotes
                </Link>
              </p>
            </div>
          ) : (
            <>
              <p className="mb-2">You can’t quote right now because:</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
                {dash.eligibility.reasons.map((r) => (
                  <li key={r.code}>{r.message}</li>
                ))}
              </ul>
            </>
          )}
        </Section>

        <Alert tone="info">
          Your name is locked after approval. You can still update your bio, languages, services and
          availability.
        </Alert>

        {APPLICATION_PARTS.map((p) => (
          <Section key={p.key} id={p.key} title={p.label}>
            <Part part={p.key} dash={dash} catalog={catalog} />
          </Section>
        ))}
      </div>
    </main>
  );
}
