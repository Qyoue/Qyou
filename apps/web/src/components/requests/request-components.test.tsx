// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CatalogTree } from '@/lib/catalog-tree';
import type { Task } from '@/lib/catalog';
import type { OwnerQuote, RequestView } from '@/lib/requests';
import { POSTING_NOTICE, SELECTION_NOTICE } from './limitation-notice';
import { NewRequestForm, type VenueForForm } from './new-request-form';
import { CancelRequestForm, SelectQuoteButton } from './quote-actions';
import { QuoteCard } from './quote-card';
import { QuoteForm, WithdrawQuoteButton } from './quote-form';
import { RequestFacts, RequestRow, StatusPill } from './request-summary';

const push = vi.fn<(path: string) => void>();
const refresh = vi.fn<() => void>();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh, replace: vi.fn<() => void>() }),
}));

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
function mockFetch(handler: (url: string, init: RequestInit) => Response) {
  const fn = vi.fn<typeof fetch>(async (url, init) => handler(String(url), init ?? {}));
  vi.stubGlobal('fetch', fn);
  return fn;
}
const lastCall = (fn: ReturnType<typeof mockFetch>) =>
  fn.mock.calls.at(-1) as unknown as [string, RequestInit];
const lastBody = (fn: ReturnType<typeof mockFetch>) => JSON.parse(String(lastCall(fn)[1].body));

// jsdom has no modal dialog support; this is the part of the browser behaviour the tests rely on.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  push.mockReset();
  refresh.mockReset();
});

const task = (id: string, name: string, eligibility: Task['eligibility']): Task => ({
  id,
  slug: id,
  name,
  description: 'd',
  kind: 'QUEUE_HOLDING',
  eligibility,
  requiresPersonalPresence: false,
  requiresCredentials: false,
  authorizationNotes: eligibility === 'REQUIRES_AUTHORIZATION' ? 'A signed letter from you.' : null,
  restrictionNotes: eligibility === 'NOT_DELEGABLE' ? 'In person only.' : null,
});
const catalog: CatalogTree = {
  cities: [
    {
      id: 'city-1',
      slug: 'lagos',
      name: 'Lagos',
      state: 'Lagos',
      latitude: 1,
      longitude: 1,
      timezone: 'Africa/Lagos',
      locationCount: 0,
    },
  ],
  categories: [
    {
      category: {
        id: 'cat-1',
        slug: 'banks',
        name: 'Banks',
        description: 'd',
        iconKey: 'bank',
        taskCount: 3,
        locationCount: 0,
      },
      tasks: [
        task('hold', 'Hold your place', 'ELIGIBLE'),
        task('docs', 'Submit documents', 'REQUIRES_AUTHORIZATION'),
        task('bio', 'Biometrics', 'NOT_DELEGABLE'),
      ],
    },
  ],
};
const created = { request: { id: 'req-123' }, quotes: [] };

type User = ReturnType<typeof userEvent.setup>;
const next = (user: User) => user.click(screen.getByRole('button', { name: 'Continue' }));
const post = (user: User) => user.click(screen.getByRole('button', { name: 'Post request' }));
const pickTask = (user: User, name: RegExp) => user.click(screen.getByRole('radio', { name }));

/** Step 1 (type + task) and step 2 (city), leaving the form on step 2. */
async function toWhere(user: User, taskName = /Hold your place/) {
  await user.selectOptions(screen.getByLabelText('Type of place'), 'banks');
  await pickTask(user, taskName);
  await next(user);
  await user.selectOptions(screen.getByLabelText('City'), 'city-1');
}
/** All the way to step 3 with a description typed. */
async function toPost(user: User, taskName = /Hold your place/) {
  await toWhere(user, taskName);
  if (screen.queryByRole('checkbox')) await user.click(screen.getByRole('checkbox'));
  await next(user);
  await user.type(
    screen.getByLabelText('Describe the job'),
    'Hold my place in the morning line please.',
  );
}
const renderForm = (initial: Parameters<typeof NewRequestForm>[0]['initial'] = {}) =>
  render(<NewRequestForm catalog={catalog} venue={null} today="2026-10-24" initial={initial} />);

describe('NewRequestForm', () => {
  it('never offers a non-delegable task, and explains why it can’t be chosen', async () => {
    renderForm({ category: 'banks' });
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.queryByRole('radio', { name: /Biometrics/ })).toBeNull();
    expect(screen.getByText('Biometrics.').closest('li')!.textContent).toContain('In person only.');
  });

  it('goes step by step, keeps what was typed when going back, and posts nothing until the end', async () => {
    const fetchMock = mockFetch(() => json(201, created));
    renderForm();
    const user = userEvent.setup();
    expect(screen.getByText('Step 1 of 3: Task')).toBeTruthy();
    await toPost(user);
    expect(screen.getByText('Step 3 of 3: Details and post')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect((screen.getByLabelText('City') as HTMLSelectElement).value).toBe('city-1');
    await next(user);
    expect((screen.getByLabelText('Describe the job') as HTMLTextAreaElement).value).toBe(
      'Hold my place in the morning line please.',
    );
    await post(user);
    await waitFor(() => expect(push).toHaveBeenCalledWith('/requests/req-123'));
    expect(lastCall(fetchMock)[0]).toBe('/api/v1/service-requests');
    expect(lastBody(fetchMock)).toEqual({
      taskId: 'hold',
      cityId: 'city-1',
      description: 'Hold my place in the morning line please.',
      schedule: { kind: 'FLEXIBLE' },
    });
  });

  it('will not move on without a task, a city, or a day when a day was asked for', async () => {
    renderForm();
    const user = userEvent.setup();
    await next(user);
    expect(screen.getByText('Choose what you need done.')).toBeTruthy();
    await user.selectOptions(screen.getByLabelText('Type of place'), 'banks');
    await pickTask(user, /Hold your place/);
    await next(user);
    await next(user);
    expect(screen.getByText('Choose a city.')).toBeTruthy();
    expect(screen.getByLabelText('City').getAttribute('aria-invalid')).toBe('true');
    await user.selectOptions(screen.getByLabelText('City'), 'city-1');
    await user.click(screen.getByLabelText('On a specific day'));
    await next(user);
    expect(screen.getByText('Choose the day you need help.')).toBeTruthy();
    expect(screen.getByText('Step 2 of 3: Where and when')).toBeTruthy();
  });

  it('asks for authorization only for tasks that need it, requires it, and sends the confirmation', async () => {
    const fetchMock = mockFetch(() => json(201, created));
    renderForm();
    const user = userEvent.setup();
    await toWhere(user);
    expect(screen.queryByRole('checkbox')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await pickTask(user, /Submit documents/);
    await next(user);
    expect(screen.getByText('A signed letter from you.')).toBeTruthy();
    await next(user);
    expect(screen.getByText('Confirm that you will provide this authorization.')).toBeTruthy();
    await user.click(screen.getByRole('checkbox'));
    await next(user);
    await user.type(screen.getByLabelText('Describe the job'), 'Submit my documents please.');
    await post(user);
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(lastBody(fetchMock)).toMatchObject({ taskId: 'docs', confirmsAuthorization: true });
  });

  it('sends a dated schedule with the chosen time of day and restricts the date picker to today onwards', async () => {
    const fetchMock = mockFetch(() => json(201, created));
    renderForm();
    const user = userEvent.setup();
    await toWhere(user);
    await user.click(screen.getByLabelText('On a specific day'));
    expect(screen.getByLabelText('Day').getAttribute('min')).toBe('2026-10-24');
    await user.type(screen.getByLabelText('Day'), '2026-10-30');
    await user.selectOptions(screen.getByLabelText('Time of day'), 'Morning');
    await next(user);
    await user.type(screen.getByLabelText('Describe the job'), 'Hold my place please.');
    await post(user);
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(lastBody(fetchMock).schedule).toEqual({
      kind: 'ON_DATE',
      date: '2026-10-30',
      period: 'MORNING',
    });
  });

  it('takes the customer to the step that holds an API field error, without navigating', async () => {
    mockFetch(() =>
      json(400, {
        message: 'Validation failed',
        issues: [{ path: 'schedule.date', message: 'That day has passed.' }],
      }),
    );
    renderForm();
    const user = userEvent.setup();
    await toPost(user);
    await post(user);
    expect(await screen.findByText('Step 2 of 3: Where and when')).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it('shows an API error about the description on the last step', async () => {
    mockFetch(() =>
      json(400, {
        message: 'Validation failed',
        issues: [{ path: 'description', message: 'Please remove phone numbers, email addresses.' }],
      }),
    );
    renderForm();
    const user = userEvent.setup();
    await toPost(user);
    await post(user);
    expect(await screen.findByText(/Please remove phone numbers/)).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it('at a venue: sends locationId (not cityId) and lists only tasks the venue allows', async () => {
    const venue: VenueForForm = {
      id: 'venue-1',
      name: 'Ikeja Branch',
      address: '1 Test Street',
      city: { slug: 'lagos', name: 'Lagos', state: 'Lagos' },
      category: { slug: 'banks', name: 'Banks' },
      tasks: [
        {
          ...task('hold', 'Hold your place', 'ELIGIBLE'),
          effectiveEligibility: 'NOT_DELEGABLE',
          venueNotes: [{ rule: 'PROHIBITED', note: 'No line holding here.' }],
        },
        {
          ...task('docs', 'Submit documents', 'REQUIRES_AUTHORIZATION'),
          effectiveEligibility: 'REQUIRES_AUTHORIZATION',
          venueNotes: [{ rule: 'ADVISORY', note: 'Mornings are busy.' }],
        },
      ],
    };
    const fetchMock = mockFetch(() => json(201, created));
    render(<NewRequestForm catalog={catalog} venue={venue} today="2026-10-24" initial={{}} />);
    expect(screen.queryByLabelText('Type of place')).toBeNull();
    expect(screen.queryByRole('radio', { name: /Hold your place/ })).toBeNull();
    expect(screen.getByText('Hold your place.').closest('li')!.textContent).toContain(
      'No line holding here.',
    );
    const user = userEvent.setup();
    await pickTask(user, /Submit documents/);
    await next(user);
    expect(screen.getByText('Ikeja Branch')).toBeTruthy();
    expect(screen.getByText('Mornings are busy.')).toBeTruthy();
    expect(screen.queryByLabelText('City')).toBeNull();
    await user.click(screen.getByRole('checkbox'));
    await next(user);
    await user.type(
      screen.getByLabelText('Describe the job'),
      'Submit my prepared documents please.',
    );
    await post(user);
    await waitFor(() => expect(push).toHaveBeenCalled());
    const body = lastBody(fetchMock);
    expect(body).toMatchObject({
      taskId: 'docs',
      locationId: 'venue-1',
      confirmsAuthorization: true,
    });
    expect(body).not.toHaveProperty('cityId');
  });

  it('warns about contact details and says, beside the final button, that nothing is paid or booked', async () => {
    renderForm();
    expect(screen.queryByRole('note')).toBeNull(); // not before it matters
    await toPost(userEvent.setup());
    expect(
      screen.getByText(/Don’t include phone numbers, email addresses, links or ID numbers/),
    ).toBeTruthy();
    const notice = screen.getByRole('note');
    expect(notice.textContent).toContain(POSTING_NOTICE);
    const submit = screen.getByRole('button', { name: 'Post request' });
    expect(submit.getAttribute('aria-describedby')).toBe(notice.id);
    expect(notice.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('limitation notices', () => {
  it('use exactly the approved words', () => {
    expect(POSTING_NOTICE).toBe(
      'You’re not paying or booking yet. Your request will be shared with eligible assistants so they can send you quotes.',
    );
    expect(SELECTION_NOTICE).toBe(
      'You’re selecting your preferred assistant, not making a payment or confirming a booking. Booking and payment aren’t available yet.',
    );
  });

  it('never reads as a confirmation of payment or booking', () => {
    for (const text of [POSTING_NOTICE, SELECTION_NOTICE]) {
      expect(text).not.toMatch(/\b(paid|booked|confirmed|payment received|booking confirmed)\b/i);
      expect(text).toMatch(/not (paying|making a payment)/i);
    }
  });
});

const quote = (over: Partial<OwnerQuote> = {}): OwnerQuote => ({
  id: 'q1',
  status: 'PENDING',
  amountKobo: 250_050,
  currency: 'NGN',
  message: null,
  createdAt: '2026-10-24T10:00:00.000Z',
  selectable: true,
  assistant: {
    displayName: 'Ada O.',
    slug: 'ada-1',
    languages: [{ code: 'en', name: 'English' }],
    profile: {
      cities: ['Lagos'],
      availability: {
        windows: [{ dayOfWeek: 1, start: '08:00', end: '12:00' }],
        disclaimer: 'Preferred working times only.',
      },
      verification: { email: true, identity: 'Manual review by Qyou' },
      memberSince: '2026-03',
    },
  },
  ...over,
});

describe('QuoteCard', () => {
  const card = (q: OwnerQuote, acceptingQuotes = true) =>
    render(
      <QuoteCard
        quote={q}
        requestId="r1"
        taskName="Hold your place"
        acceptingQuotes={acceptingQuotes}
      />,
    );

  it('shows what a customer compares, from public profile data only, and invents nothing', () => {
    const { container } = card(quote());
    const text = container.textContent!;
    for (const expected of [
      'Ada O.',
      '₦2,500.50',
      'Hold your place',
      'Lagos',
      'English',
      'Mon 08:00–12:00',
      '(not a guarantee)',
      'Email verified',
      'Identity: Manual review by Qyou',
      'Approved March 2026',
    ])
      expect(text).toContain(expected);
    expect(text).not.toMatch(/rating|review(s)? from|stars?|jobs? completed|years of experience/i);
    expect(screen.getByRole('button', { name: 'Choose Ada O.' })).toBeTruthy();
  });

  it('claims no checks and offers no choice when there is no public profile', () => {
    const { container } = card(
      quote({
        selectable: false,
        assistant: {
          displayName: 'Ada O.',
          slug: null,
          languages: [{ code: 'en', name: 'English' }],
          profile: null,
        },
      }),
    );
    expect(container.textContent).not.toMatch(/verified|identity|approved|serves/i);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(/can’t take this job right now/)).toBeTruthy();
  });

  it('says the request takes no more decisions once it is closed', () => {
    card(quote(), false);
    expect(screen.getByText('This request is no longer accepting decisions.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Choose/ })).toBeNull();
  });
});

describe('SelectQuoteButton', () => {
  it('opens a labelled dialog with the notice before anything is sent, then posts the selection', async () => {
    const fetchMock = mockFetch(() => json(200, {}));
    render(<SelectQuoteButton requestId="r1" quote={quote()} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Choose Ada O.' }));
    expect(fetchMock).not.toHaveBeenCalled(); // one click is not enough
    const dialog = screen.getByRole('dialog', { name: 'Choose Ada O.?' });
    expect(dialog.textContent).toContain('₦2,500.50');
    expect(screen.getByRole('note').textContent).toContain(SELECTION_NOTICE);
    const confirm = screen.getByRole('button', { name: 'Yes, select this assistant' });
    expect(confirm.getAttribute('aria-describedby')).toBe(screen.getByRole('note').id);
    await user.click(confirm);
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(lastCall(fetchMock)[0]).toBe('/api/v1/service-requests/r1/quotes/q1/select');
    expect(lastCall(fetchMock)[1].method).toBe('POST');
  });

  it('“Not now” closes the dialog and sends nothing', async () => {
    const fetchMock = mockFetch(() => json(200, {}));
    render(<SelectQuoteButton requestId="r1" quote={quote()} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Choose Ada O.' }));
    await user.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the API’s conflict message, blocks a retry, and refreshes the stale page on close', async () => {
    mockFetch(() => json(409, { message: 'A quote has already been accepted for this request' }));
    render(<SelectQuoteButton requestId="r1" quote={quote()} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Choose Ada O.' }));
    await user.click(screen.getByRole('button', { name: 'Yes, select this assistant' }));
    expect(await screen.findByText(/already been accepted/)).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Yes, select this assistant' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(refresh).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Choose Ada O.' })).toBeTruthy();
  });
});

describe('CancelRequestForm', () => {
  it('makes the reason optional before acceptance and posts it when given', async () => {
    const fetchMock = mockFetch(() => json(200, {}));
    render(<CancelRequestForm requestId="r1" status="QUOTED" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Cancel this request' }));
    expect(screen.getByText(/Reason \(optional\)/)).toBeTruthy();
    await user.type(screen.getByLabelText(/Reason/), 'No longer needed.');
    await user.click(screen.getByRole('button', { name: 'Cancel request' }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(lastCall(fetchMock)[0]).toBe('/api/v1/service-requests/r1/cancel');
    expect(lastBody(fetchMock)).toEqual({ reason: 'No longer needed.' });
  });

  it('sends no reason at all when the box holds only whitespace (the API decides, never the client)', async () => {
    const fetchMock = mockFetch(() => json(200, {}));
    render(<CancelRequestForm requestId="r1" status="QUOTED" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Cancel this request' }));
    await user.type(screen.getByLabelText(/Reason/), '   ');
    await user.click(screen.getByRole('button', { name: 'Cancel request' }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(lastBody(fetchMock)).toEqual({});
  });

  it('says the reason is required after a quote was accepted and surfaces the API error', async () => {
    mockFetch(() =>
      json(400, {
        message: 'Validation failed',
        issues: [{ path: 'reason', message: 'Say why you are cancelling after accepting a quote' }],
      }),
    );
    render(<CancelRequestForm requestId="r1" status="QUOTE_ACCEPTED" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Cancel this request' }));
    expect(screen.getByText(/required: an assistant was chosen/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Cancel request' }));
    expect(await screen.findByText(/Say why you are cancelling/)).toBeTruthy();
  });
});

describe('QuoteForm', () => {
  it('converts naira to whole kobo exactly and sends NGN', async () => {
    const fetchMock = mockFetch(() => json(201, {}));
    render(<QuoteForm requestId="r1" />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Your price (₦)'), '2,500.50');
    expect(screen.getByText('You will be quoting ₦2,500.50.')).toBeTruthy();
    await user.type(screen.getByLabelText(/Message/), 'I can be there from 7am.');
    await user.click(screen.getByRole('button', { name: 'Send quote' }));
    expect(await screen.findByText('Quote sent.')).toBeTruthy();
    expect(lastCall(fetchMock)[0]).toBe('/api/v1/assistants/me/requests/r1/quotes');
    expect(lastBody(fetchMock)).toEqual({
      amountKobo: 250_050,
      currency: 'NGN',
      message: 'I can be there from 7am.',
    });
  });

  it('rejects bad amounts locally without calling the API', async () => {
    const fetchMock = mockFetch(() => json(201, {}));
    render(<QuoteForm requestId="r1" />);
    const user = userEvent.setup();
    for (const [typed, message] of [
      ['', /Enter your price/],
      ['abc', /like 2500/],
      ['50', /minimum quote/],
      ['600000', /maximum quote/],
    ] as const) {
      const input = screen.getByLabelText('Your price (₦)');
      await user.clear(input);
      if (typed) await user.type(input, typed);
      await user.click(screen.getByRole('button', { name: 'Send quote' }));
      expect(await screen.findByText(message)).toBeTruthy();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      'an assistant who is no longer eligible (403)',
      403,
      { code: 'ASSISTANT_NOT_ELIGIBLE', message: 'You cannot accept paid jobs yet', reasons: [] },
      /not currently eligible/,
    ],
    ['a session that ended (401)', 401, {}, /log in again/],
    [
      'a request that closed or changed (404)',
      404,
      { message: 'Request not found' },
      /could not find that/,
    ],
    ['a server failure (500)', 500, { message: 'ECONNREFUSED 10.0.0.5:5432' }, /on our side/],
  ])('gives clear, safe feedback for %s', async (_name, status, body, expected) => {
    mockFetch(() => json(status, body));
    render(<QuoteForm requestId="r1" />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Your price (₦)'), '2500');
    await user.click(screen.getByRole('button', { name: 'Send quote' }));
    expect(await screen.findByText(expected)).toBeTruthy();
    expect(screen.queryByText(/blocked/)).toBeNull();
    expect(screen.queryByText(/ECONNREFUSED|10\.0\.0\.5/)).toBeNull();
  });

  it('shows the API’s message for conflicts (e.g. a duplicate quote)', async () => {
    mockFetch(() => json(409, { message: 'You already have an active quote on this request' }));
    render(<QuoteForm requestId="r1" />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Your price (₦)'), '2500');
    await user.click(screen.getByRole('button', { name: 'Send quote' }));
    expect(await screen.findByText(/already have an active quote/)).toBeTruthy();
  });
});

describe('WithdrawQuoteButton', () => {
  it('posts the withdrawal', async () => {
    const fetchMock = mockFetch(() => json(200, {}));
    render(<WithdrawQuoteButton quoteId="q9" />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Withdraw quote' }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(lastCall(fetchMock)[0]).toBe('/api/v1/assistants/me/quotes/q9/withdraw');
  });
});

const request = (over: Partial<RequestView> = {}): RequestView => ({
  id: 'r1',
  status: 'QUOTED',
  acceptingQuotes: true,
  task: { slug: 'hold', name: 'Hold your place', category: { slug: 'banks', name: 'Banks' } },
  city: { slug: 'lagos', name: 'Lagos', state: 'Lagos' },
  location: null,
  description: 'Hold my place please.',
  constraints: 'Bring a stool.',
  schedule: { kind: 'ON_DATE', date: '2026-10-31', period: 'MORNING' },
  authorization: { required: false, confirmed: false, notes: null },
  pendingQuoteCount: 2,
  expiresAt: '2026-10-31T23:00:00.000Z',
  createdAt: '2026-10-24T10:00:00.000Z',
  acceptedAt: null,
  closedAt: null,
  closureReason: null,
  ...over,
});

describe('request summary', () => {
  it('renders the facts and the schedule in words', () => {
    const out = renderToStaticMarkup(<RequestFacts request={request()} />);
    expect(out).toContain('Hold your place');
    expect(out).toContain('Saturday, 31 October 2026, morning');
    expect(out).toContain('Bring a stool.');
  });

  it('labels every status honestly, including expired', () => {
    for (const [status, label] of [
      ['OPEN', 'Open for quotes'],
      ['QUOTED', 'Quotes received'],
      ['QUOTE_ACCEPTED', 'Quote accepted'],
      ['CANCELLED', 'Cancelled'],
      ['EXPIRED', 'Expired'],
    ] as const)
      expect(renderToStaticMarkup(<StatusPill status={status} />)).toContain(label);
  });

  it('shows waiting quotes on a live request but not on a cancelled one', () => {
    expect(renderToStaticMarkup(<RequestRow request={request()} href="/requests/r1" />)).toContain(
      '2 quotes waiting',
    );
    expect(
      renderToStaticMarkup(
        <RequestRow request={request({ status: 'CANCELLED' })} href="/requests/r1" />,
      ),
    ).not.toContain('waiting');
  });
});
