import { expect, test, type Page } from '@playwright/test';
import type { Account } from '../src/api.js';
import { db } from '../src/db.js';
import {
  createAdmin,
  createApprovedAssistant,
  createCustomer,
  postQuote,
  postRequest,
  type Assistant,
  type Catalog,
} from '../src/fixtures.js';
import { getCatalog } from '../src/state.js';
import { loginViaUi, fillRequestSteps } from '../src/ui.js';

const POSTING =
  'You’re not paying or booking yet. Your request will be shared with eligible assistants so they can send you quotes.';
const SELECTION =
  'You’re selecting your preferred assistant, not making a payment or confirming a booking. Booking and payment aren’t available yet.';

/** The retired site-wide announcement, and the other ways the product used to say the same thing. */
const GLOBAL_MESSAGING =
  /early development|payment and booking confirmation are not live|what’s live today|not available yet: payment/i;

async function expectNoGlobalMessaging(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('h1').first()).toBeVisible();
  await expect(page.locator('body'), path).not.toContainText(GLOBAL_MESSAGING);
  await expect(page.locator('footer'), path).not.toContainText(/payment|booking/i);
}

test.describe('contextual notices and email-only onboarding', () => {
  let catalog: Catalog;
  let customer: Account;
  let ada: Assistant;
  let applicant: Assistant;
  let requestId: string;

  test.beforeAll(async () => {
    catalog = getCatalog();
    const admin = await createAdmin();
    customer = await createCustomer('Nora Notices');
    ada = await createApprovedAssistant(admin, {
      displayName: 'Ada Notices',
      cityIds: [catalog.cityA.id],
      taskIds: [catalog.hold.id],
    });
    applicant = await createApprovedAssistant(admin, {
      displayName: 'Abe Applicant',
      cityIds: [catalog.cityA.id],
      taskIds: [catalog.hold.id],
      stopAt: 'DRAFT',
    });
    requestId = await postRequest(customer, catalog);
    await postQuote(ada, requestId, 450_000);
  });

  test('public pages carry no development announcement and no notice', async ({ page }) => {
    for (const path of [
      '/',
      '/search',
      '/assistants',
      `/assistants/${ada.slug}`,
      '/login',
      '/register',
    ]) {
      await expectNoGlobalMessaging(page, path);
      await expect(page.getByText(POSTING), path).toHaveCount(0);
      await expect(page.getByText(SELECTION), path).toHaveCount(0);
    }
    await page.goto('/register');
    await expect(page.locator('main')).not.toContainText(/book trusted people/i);
  });

  test('signed-in pages outside the two decisions carry no announcement', async ({ page }) => {
    await loginViaUi(page, customer);
    for (const path of ['/account', '/requests']) {
      await expectNoGlobalMessaging(page, path);
      await expect(page.getByText(POSTING)).toHaveCount(0);
      await expect(page.getByText(SELECTION)).toHaveCount(0);
    }
  });

  test('the posting notice appears at the final step, with the final button', async ({ page }) => {
    await loginViaUi(page, customer);
    await expectNoGlobalMessaging(page, '/requests/new');
    await expect(page.getByText(POSTING)).toHaveCount(0); // not before it matters
    await fillRequestSteps(page, {
      category: catalog.category.name,
      task: catalog.hold.name,
      city: catalog.cityA.name,
    });
    await expect(page.getByRole('note')).toHaveText(new RegExp(POSTING));
    await expect(page.getByRole('button', { name: 'Post request' })).toHaveAccessibleDescription(
      new RegExp(POSTING),
    );
  });

  test('the selection notice shows while comparing and again before confirming', async ({
    page,
  }) => {
    await loginViaUi(page, customer);
    await page.goto(`/requests/${requestId}`);
    await expect(page.getByText(SELECTION)).toHaveCount(1);
    await page.getByRole('button', { name: /^Choose / }).click();
    await expect(page.getByText(SELECTION)).toHaveCount(2);
    // Nothing has been sent yet: the notice precedes the decision.
    const before = await db().query('SELECT status FROM service_requests WHERE id = $1', [
      requestId,
    ]);
    expect(before.rows[0].status).toBe('QUOTED');

    await page.getByRole('button', { name: 'Yes, select this assistant' }).click();
    await expect(page.getByRole('heading', { name: 'Accepted quote' })).toBeVisible();
    // After accepting, the page still says plainly that nothing was paid or booked.
    await expect(page.locator('main')).toContainText(
      'Nothing has been charged and no booking exists',
    );
    await expect(page.getByText(SELECTION)).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText(
      /booking confirmed|payment received|you have booked/i,
    );
  });

  test('an applicant is never asked for a phone number, on any part of the application', async ({
    page,
  }) => {
    await loginViaUi(page, applicant.account);
    for (const step of ['profile', 'services', 'availability', 'private', 'submit']) {
      await page.goto(`/assistant?step=${step}`);
      await expect(page.getByRole('navigation', { name: 'Application progress' })).toBeVisible();
      await expect(page.locator('main'), step).not.toContainText(
        /phone|mobile|sms|verification code/i,
      );
      await expect(
        page.locator('input[type="tel"], input[autocomplete="one-time-code"]'),
      ).toHaveCount(0);
    }

    // Submitting works from the UI with no phone anywhere, and then the timeline takes over.
    await page.getByRole('button', { name: 'Submit for review' }).click();
    await expect(page.getByRole('list', { name: 'Review progress' })).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/phone|mobile|sms/i);
    const state = await db().query('SELECT status FROM assistant_profiles WHERE id = $1', [
      applicant.profileId,
    ]);
    expect(state.rows[0].status).toBe('SUBMITTED');
  });

  test('the page that invites someone to apply asks for no phone number either', async ({
    page,
  }) => {
    const newcomer = await createCustomer('Nia Newcomer');
    await loginViaUi(page, newcomer);
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { name: 'What we require' })).toBeVisible();
    await expect(page.locator('main')).toContainText('A verified email address.');
    await expect(page.locator('main')).not.toContainText(/phone|mobile|sms/i);
  });

  test('step by step: each part saves, moves on, and keeps what was saved', async ({ page }) => {
    const starter = await createCustomer('Stella Stepper');
    await loginViaUi(page, starter);
    await page.goto('/assistant');
    await page.getByLabel('Display name').fill('Stella S.');
    await page.getByRole('button', { name: 'Start my application' }).click();

    await expect(page.getByRole('heading', { name: 'Tell customers about you' })).toBeVisible();
    await page
      .getByLabel('About you')
      .fill('I have waited in bank and government queues for years and I am always punctual.');
    await page.getByText('English', { exact: true }).click();
    await page.getByRole('button', { name: 'Save and continue' }).click();

    await expect(page).toHaveURL(/step=services/);
    await expect(page.getByRole('heading', { name: 'Where and how can you help?' })).toBeVisible();
    await page.goto('/assistant?step=profile');
    await expect(page.getByLabel('About you')).toHaveValue(/waited in bank/);
  });
});
