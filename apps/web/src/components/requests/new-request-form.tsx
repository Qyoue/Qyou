'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { CatalogTree } from '@/lib/catalog-tree';
import type { EffectiveTask, Eligibility } from '@/lib/catalog';
import { PERIOD_LABEL, type OwnRequestDetail, type TimePeriod } from '@/lib/requests';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { controlClasses, FieldError, labelClasses } from '../ui/field';
import { StepProgress } from '../ui/step-progress';
import { useApiAction } from '../assistant/use-api-action';
import { LimitationNotice, POSTING_NOTICE } from './limitation-notice';

export interface VenueForForm {
  id: string;
  name: string;
  address: string;
  city: { slug: string; name: string; state: string };
  category: { slug: string; name: string };
  tasks: EffectiveTask[];
}

interface TaskChoice {
  id: string;
  name: string;
  eligibility: Eligibility;
  authorizationNotes: string | null;
  restrictionNotes: string | null;
  venueNotes: string[];
}

interface Group {
  slug: string;
  label: string;
  tasks: TaskChoice[];
}

const STEP_LABELS = ['Task', 'Where and when', 'Details and post'] as const;
const STEP_TITLES = ['What do you need done?', 'Where and when?', 'Add the details'] as const;

/** Which step holds the field an API error points at, so the customer is taken straight to it. */
const stepForField = (field: string): 1 | 2 | 3 => {
  if (field === 'taskId') return 1;
  if (field === 'description' || field === 'constraints') return 3;
  return 2;
};

function groupsFor(catalog: CatalogTree, venue: VenueForForm | null): Group[] {
  if (venue)
    return [
      {
        slug: venue.category.slug,
        label: venue.category.name,
        tasks: venue.tasks.map((t) => ({
          id: t.id,
          name: t.name,
          eligibility: t.effectiveEligibility,
          authorizationNotes:
            t.authorizationNotes ??
            t.venueNotes.find((n) => n.rule === 'REQUIRES_AUTHORIZATION')?.note ??
            null,
          restrictionNotes: t.venueNotes.map((n) => n.note).join(' ') || t.restrictionNotes,
          venueNotes: t.venueNotes.map((n) => n.note),
        })),
      },
    ];
  return catalog.categories.map(({ category, tasks }) => ({
    slug: category.slug,
    label: category.name,
    tasks: tasks.map((t) => ({ ...t, venueNotes: [] })),
  }));
}

/**
 * Post a request in three steps. Everything typed is kept while moving between steps, and nothing
 * is sent until "Post request". The API re-validates everything (task delegable, venue consistent,
 * contact details, dates); this form only guides. The authorization checkbox appears exactly when
 * the chosen task (as it applies at this venue) needs the customer's authorization.
 */
export function NewRequestForm({
  catalog,
  venue,
  today,
  initial,
}: {
  catalog: CatalogTree;
  venue: VenueForForm | null;
  today: string;
  initial: {
    taskId?: string | undefined;
    cityId?: string | undefined;
    category?: string | undefined;
  };
}) {
  const router = useRouter();
  const { run, pending, error, fieldErrors } = useApiAction();
  const groups = groupsFor(catalog, venue);
  const delegable = groups.flatMap((g) => g.tasks.filter((t) => t.eligibility !== 'NOT_DELEGABLE'));

  const initialTask = delegable.find((t) => t.id === initial.taskId)?.id ?? '';
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [taskId, setTaskId] = useState(initialTask);
  const [categorySlug, setCategorySlug] = useState(
    venue?.category.slug ??
      groups.find((g) => g.tasks.some((t) => t.id === initialTask))?.slug ??
      groups.find((g) => g.slug === initial.category)?.slug ??
      '',
  );
  const [cityId, setCityId] = useState(
    catalog.cities.some((c) => c.id === initial.cityId) ? (initial.cityId ?? '') : '',
  );
  const [description, setDescription] = useState('');
  const [constraints, setConstraints] = useState('');
  const [kind, setKind] = useState<'FLEXIBLE' | 'ON_DATE'>('FLEXIBLE');
  const [date, setDate] = useState('');
  const [period, setPeriod] = useState<TimePeriod>('ANY');
  const [confirms, setConfirms] = useState(false);
  const [local, setLocal] = useState<{ field: string; message: string } | null>(null);

  const group = groups.find((g) => g.slug === categorySlug);
  const task = delegable.find((t) => t.id === taskId);
  const needsAuthorization = task?.eligibility === 'REQUIRES_AUTHORIZATION';
  const cityName = venue?.city.name ?? catalog.cities.find((c) => c.id === cityId)?.name;
  const when =
    kind === 'FLEXIBLE'
      ? 'Flexible, next two weeks'
      : [date || 'No day chosen', PERIOD_LABEL[period]].join(', ');
  const message = (field: string) =>
    fieldErrors[field] ?? (local?.field === field ? local.message : undefined);

  // Move focus to the step heading when the step changes (not on first load).
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    heading.current?.focus();
  }, [step]);

  function problemWith(target: 1 | 2): { field: string; message: string } | null {
    if (target === 1)
      return task ? null : { field: 'taskId', message: 'Choose what you need done.' };
    if (!venue && !cityId) return { field: 'cityId', message: 'Choose a city.' };
    if (needsAuthorization && !confirms)
      return {
        field: 'confirmsAuthorization',
        message: 'Confirm that you will provide this authorization.',
      };
    if (kind === 'ON_DATE' && !date)
      return { field: 'schedule.date', message: 'Choose the day you need help.' };
    return null;
  }

  function go(target: 1 | 2 | 3) {
    setLocal(null);
    setStep(target);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (step < 3) {
      const problem = problemWith(step as 1 | 2);
      if (problem) return setLocal(problem);
      return go((step + 1) as 2 | 3);
    }
    setLocal(null);
    const res = await run<OwnRequestDetail>('POST', '/api/v1/service-requests', {
      taskId,
      ...(venue ? { locationId: venue.id } : { cityId }),
      description,
      ...(constraints.trim() ? { constraints } : {}),
      schedule: kind === 'FLEXIBLE' ? { kind } : { kind, date, period },
      ...(needsAuthorization ? { confirmsAuthorization: confirms } : {}),
    });
    if (res.ok) return router.push(`/requests/${res.data.request.id}`);
    const field = Object.keys(res.fieldErrors)[0];
    if (field) setStep(stepForField(field));
  }

  const summary = (
    <dl className="grid grid-cols-[4rem_1fr] gap-x-3 gap-y-2 text-sm">
      <dt className="text-ink-muted">Task</dt>
      <dd className="font-semibold">{task?.name ?? 'Not chosen yet'}</dd>
      <dt className="text-ink-muted">Where</dt>
      <dd className="font-semibold">
        {venue ? `${venue.name}, ${cityName}` : (cityName ?? 'Not chosen yet')}
      </dd>
      <dt className="text-ink-muted">When</dt>
      <dd className="font-semibold">{when}</dd>
    </dl>
  );

  const unavailable = group?.tasks.filter((t) => t.eligibility === 'NOT_DELEGABLE') ?? [];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_19rem] lg:items-start">
      <form onSubmit={onSubmit} className="space-y-6" noValidate>
        <StepProgress step={step} labels={STEP_LABELS} />
        <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">
          {STEP_TITLES[step - 1]}
        </h2>

        {step === 1 ? (
          <>
            {!venue ? (
              <div>
                <label htmlFor="category" className={labelClasses}>
                  Type of place
                </label>
                <select
                  id="category"
                  value={categorySlug}
                  onChange={(e) => {
                    setCategorySlug(e.target.value);
                    setTaskId('');
                    setConfirms(false);
                    setLocal(null);
                  }}
                  className={`h-12 ${controlClasses()}`}
                >
                  <option value="">Choose a type of place</option>
                  {groups.map((g) => (
                    <option key={g.slug} value={g.slug}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {group ? (
              <fieldset className="space-y-2" aria-describedby={message('taskId') && 'task-error'}>
                <legend className={labelClasses}>Task</legend>
                {group.tasks
                  .filter((t) => t.eligibility !== 'NOT_DELEGABLE')
                  .map((t) => (
                    <label
                      key={t.id}
                      className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl p-4 ${taskId === t.id ? 'border-2 border-brand-600 bg-brand-50' : 'border border-control'}`}
                    >
                      <input
                        type="radio"
                        name="task"
                        value={t.id}
                        checked={taskId === t.id}
                        onChange={() => {
                          setTaskId(t.id);
                          setConfirms(false);
                          setLocal(null);
                        }}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600"
                      />
                      <span>
                        <span className="block font-bold">{t.name}</span>
                        <span
                          className={`block text-sm ${t.eligibility === 'REQUIRES_AUTHORIZATION' ? 'font-semibold text-warning' : 'text-ink-muted'}`}
                        >
                          {t.eligibility === 'REQUIRES_AUTHORIZATION'
                            ? 'Needs your authorization'
                            : 'Can be delegated'}
                        </span>
                      </span>
                    </label>
                  ))}
              </fieldset>
            ) : (
              <p className="text-ink-muted">Choose a type of place to see its tasks.</p>
            )}
            <FieldError id="task-error" message={message('taskId') ?? fieldErrors.locationId} />
            {unavailable.length > 0 ? (
              <details>
                <summary className="min-h-11 cursor-pointer py-2 font-semibold">
                  Tasks that can’t be delegated here
                </summary>
                <ul className="space-y-2 text-sm text-ink-muted">
                  {unavailable.map((t) => (
                    <li key={t.id}>
                      <strong className="text-ink">{t.name}.</strong> {t.restrictionNotes}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            {venue ? (
              <div className="rounded-2xl bg-canvas p-4">
                <p className="font-bold">{venue.name}</p>
                <p className="text-sm text-ink-muted">
                  {venue.address}, {venue.city.name}
                </p>
              </div>
            ) : (
              <div>
                <label htmlFor="city" className={labelClasses}>
                  City
                </label>
                <select
                  id="city"
                  value={cityId}
                  onChange={(e) => {
                    setCityId(e.target.value);
                    setLocal(null);
                  }}
                  aria-invalid={message('cityId') ? true : undefined}
                  aria-describedby={message('cityId') ? 'city-error' : undefined}
                  className={`h-12 ${controlClasses(message('cityId'))}`}
                >
                  <option value="">Choose a city</option>
                  {catalog.cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <FieldError id="city-error" message={message('cityId')} />
              </div>
            )}
            <FieldError message={fieldErrors.locationId} />

            {task?.venueNotes.length ? (
              <div className="rounded-2xl bg-warning-bg p-4 text-sm">
                <p className="font-bold text-warning">At this venue</p>
                <ul className="mt-1 list-disc pl-5">
                  {task.venueNotes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {needsAuthorization ? (
              <div className="rounded-2xl bg-warning-bg p-4">
                <p className="font-bold text-warning">This task needs your authorization</p>
                {task?.authorizationNotes ? (
                  <p className="mt-1 text-sm">{task.authorizationNotes}</p>
                ) : null}
                <label className="mt-2 flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={confirms}
                    onChange={(e) => {
                      setConfirms(e.target.checked);
                      setLocal(null);
                    }}
                    aria-describedby={
                      message('confirmsAuthorization') ? 'authorization-error' : undefined
                    }
                    className="h-5 w-5 shrink-0 accent-brand-600"
                  />
                  <span>I will provide this authorization to the assistant I choose.</span>
                </label>
                <FieldError id="authorization-error" message={message('confirmsAuthorization')} />
              </div>
            ) : null}

            <fieldset>
              <legend className={labelClasses}>When?</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['FLEXIBLE', 'Flexible (next two weeks)'],
                    ['ON_DATE', 'On a specific day'],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold has-focus-visible:outline-3 has-focus-visible:outline-focus ${kind === value ? 'border-2 border-brand-600 bg-brand-50' : 'border border-control'}`}
                  >
                    <input
                      type="radio"
                      name="kind"
                      className="sr-only"
                      checked={kind === value}
                      onChange={() => setKind(value)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              {kind === 'ON_DATE' ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="date" className={labelClasses}>
                      Day
                    </label>
                    <input
                      id="date"
                      type="date"
                      value={date}
                      min={today}
                      onChange={(e) => {
                        setDate(e.target.value);
                        setLocal(null);
                      }}
                      aria-invalid={message('schedule.date') ? true : undefined}
                      aria-describedby={message('schedule.date') ? 'date-error' : undefined}
                      className={`h-12 ${controlClasses(message('schedule.date'))}`}
                    />
                    <FieldError id="date-error" message={message('schedule.date')} />
                  </div>
                  <div>
                    <label htmlFor="period" className={labelClasses}>
                      Time of day
                    </label>
                    <select
                      id="period"
                      value={period}
                      onChange={(e) => setPeriod(e.target.value as TimePeriod)}
                      className={`h-12 ${controlClasses()}`}
                    >
                      {(Object.keys(PERIOD_LABEL) as TimePeriod[]).map((p) => (
                        <option key={p} value={p}>
                          {PERIOD_LABEL[p]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}
            </fieldset>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div>
              <label htmlFor="description" className={labelClasses}>
                Describe the job
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                rows={4}
                aria-invalid={fieldErrors.description ? true : undefined}
                aria-describedby={`description-hint${fieldErrors.description ? ' description-error' : ''}`}
                className={`py-3 ${controlClasses(fieldErrors.description)}`}
              />
              <p id="description-hint" className="mt-1.5 text-sm text-ink-muted">
                Only assistants who match this request can read this. Don’t include phone numbers,
                email addresses, links or ID numbers: Qyou keeps contact details private.
              </p>
              <FieldError id="description-error" message={fieldErrors.description} />
            </div>
            <div>
              <label htmlFor="constraints" className={labelClasses}>
                Anything the assistant must know or avoid?{' '}
                <span className="font-normal">(optional)</span>
              </label>
              <textarea
                id="constraints"
                value={constraints}
                onChange={(e) => setConstraints(e.target.value)}
                maxLength={500}
                rows={2}
                aria-invalid={fieldErrors.constraints ? true : undefined}
                className={`py-3 ${controlClasses(fieldErrors.constraints)}`}
              />
              <FieldError message={fieldErrors.constraints} />
            </div>
            <div className="rounded-2xl bg-canvas p-4 lg:hidden">{summary}</div>
            <div className="text-sm">
              <p className="font-bold">What happens next</p>
              <p className="text-ink-muted">
                Quotes appear on your request page. Qyou doesn’t send notifications yet, so check
                back.
              </p>
            </div>
          </>
        ) : null}

        {error ? <Alert tone="error">{error}</Alert> : null}
        {step === 3 ? (
          <LimitationNotice id="posting-notice">{POSTING_NOTICE}</LimitationNotice>
        ) : null}
        <div className="flex gap-3">
          {step > 1 ? (
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => go((step - 1) as 1 | 2)}
            >
              Back
            </Button>
          ) : null}
          {step < 3 ? (
            <Button key="continue" type="submit" className="flex-1 sm:flex-none">
              Continue
            </Button>
          ) : (
            <Button
              key="post"
              type="submit"
              loading={pending}
              aria-describedby="posting-notice"
              className="flex-1 sm:flex-none"
            >
              {pending ? 'Posting…' : 'Post request'}
            </Button>
          )}
        </div>
      </form>
      <aside
        aria-label="Your request so far"
        className="hidden rounded-card bg-canvas p-6 lg:block"
      >
        <p className="mb-3 font-display text-lg font-bold">Your request</p>
        {summary}
      </aside>
    </div>
  );
}
