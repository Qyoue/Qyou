import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { Account } from '../src/api.js';
import {
  createAdmin,
  createApprovedAssistant,
  createCustomer,
  postQuote,
  postRequest,
  suspend,
  type Assistant,
  type Catalog,
} from '../src/fixtures.js';
import { getCatalog } from '../src/state.js';
import { loginViaUi } from '../src/ui.js';

/**
 * Automated WCAG 2.2 A/AA checks (axe) plus the things axe cannot see: sideways overflow at the
 * supported widths, and keyboard behaviour of the skip link, phone menu and confirmation dialog.
 * Automated checks find only part of what matters; they do not replace a screen-reader pass.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const WIDTHS = [320, 375, 768, 1024, 1280];

async function violations(page: Page, label: string): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return result.violations.map(
    (v) =>
      `${label}: [${v.impact}] ${v.id}: ${v.help} -> ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(' '))
        .join(' | ')}`,
  );
}

/** Scans each path at phone and desktop width and checks for sideways scrolling at every width. */
async function audit(page: Page, paths: string[]) {
  const problems: string[] = [];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (extra > 0) problems.push(`${path}: scrolls sideways by ${extra}px at ${width}px`);
      if (width === 375 || width === 1280)
        problems.push(...(await violations(page, `${path} @${width}`)));
    }
  }
  expect(problems, problems.join('\n')).toEqual([]);
}

test.describe('accessibility and responsive layout', () => {
  test.describe.configure({ timeout: 180_000 });
  let catalog: Catalog;
  let admin: Account;
  let customer: Account;
  let ada: Assistant;
  let bola: Assistant;
  let drafter: Assistant;
  let waiting: Assistant;
  let requestId: string;

  test.beforeAll(async () => {
    catalog = getCatalog();
    admin = await createAdmin();
    customer = await createCustomer('Amina Accessible');
    const mk = (displayName: string, stopAt?: 'DRAFT') =>
      createApprovedAssistant(admin, {
        displayName,
        cityIds: [catalog.cityA.id],
        taskIds: [catalog.hold.id, catalog.docs.id],
        ...(stopAt ? { stopAt } : {}),
      });
    ada = await mk('Ada Access Audit');
    bola = await mk('Bartholomew Longname-Okonkwo');
    drafter = await mk('Drafting Person', 'DRAFT');
    waiting = await mk('Waiting Person', 'DRAFT');
    const { ok } = await import('../src/api.js');
    await ok(200, 'POST', '/assistants/me/submit', {}, waiting.account.token);
    requestId = await postRequest(customer, catalog);
    await postQuote(ada, requestId, 750_000);
    await postQuote(bola, requestId, 600_000);
  });

  // Other specs list every eligible assistant: leave none of ours behind to push theirs off page 1.
  test.afterAll(async () => {
    for (const assistant of [ada, bola]) await suspend(admin, assistant);
  });

  test('public pages', async ({ page }) => {
    await audit(page, [
      '/',
      '/search',
      '/assistants',
      // An uncached URL, so the long-name card is really on the page (the plain list is cached 60 s).
      '/assistants?q=Bartholomew',
      `/assistants/${ada.slug}`,
      `/categories/${catalog.category.slug}`,
      `/locations/${catalog.venue.slug}`,
      '/login',
      '/register',
      '/forgot-password',
      '/status',
      '/reset-password',
      '/verify-email',
    ]);
  });

  test('customer pages, every request step and the confirmation dialog', async ({ page }) => {
    await loginViaUi(page, customer);
    await audit(page, ['/account', '/requests', `/requests/${requestId}`, '/requests/new']);

    const problems: string[] = [];
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/requests/new?category=${catalog.category.slug}`);
      await page.getByRole('radio', { name: new RegExp(catalog.docs.name) }).check();
      problems.push(...(await violations(page, `step 1 @${width}`)));
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByRole('button', { name: 'Continue' }).click(); // shows validation
      problems.push(...(await violations(page, `step 2 with errors @${width}`)));
      await page.getByLabel('City').selectOption({ label: catalog.cityA.name });
      await page.getByRole('checkbox').check();
      await page.getByText('On a specific day').click(); // the chip is the click target
      await expect(page.getByRole('radio', { name: 'On a specific day' })).toBeChecked();
      await page.getByLabel('Day', { exact: true }).fill('2099-01-01');
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByLabel('Describe the job')).toBeVisible();
      problems.push(...(await violations(page, `step 3 @${width}`)));

      await page.goto(`/requests/${requestId}`);
      await page
        .getByRole('button', { name: /^Choose / })
        .first()
        .click();
      await expect(page.getByRole('dialog')).toBeVisible();
      problems.push(...(await violations(page, `confirm dialog @${width}`)));
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });

  test('assistant pages for an approved assistant', async ({ page }) => {
    await loginViaUi(page, ada.account);
    await audit(page, [
      '/assistant',
      '/assistant/requests',
      `/assistant/requests/${requestId}`,
      '/assistant/quotes',
    ]);
  });

  test('every application part, and the review timeline', async ({ page, browser }) => {
    await loginViaUi(page, drafter.account);
    await audit(
      page,
      ['profile', 'services', 'availability', 'private', 'submit'].map(
        (step) => `/assistant?step=${step}`,
      ),
    );
    const context = await browser.newContext();
    const other = await context.newPage();
    await loginViaUi(other, waiting.account);
    await audit(other, ['/assistant']);
    await context.close();
  });

  test('admin review pages', async ({ page }) => {
    await loginViaUi(page, admin);
    await audit(page, ['/admin/assistants', `/admin/assistants/${waiting.profileId}`]);
  });

  test('keyboard: the skip link comes first and moves focus past the header', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('#content')).toBeFocused();
  });

  test('keyboard: the phone menu opens, closes with Escape and returns focus', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Open menu' });
    await button.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('navigation', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();

    await page.getByRole('button', { name: 'Open menu' }).click();
    await menu.getByRole('link', { name: 'Assistants' }).click();
    await expect(page).toHaveURL(/\/assistants$/);
    await expect(menu).toHaveCount(0);
  });

  test('signed in on a phone: the bottom bar marks the current section and hides nothing', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await loginViaUi(page, customer);
    await page.goto('/requests');
    const bar = page.getByRole('navigation', { name: 'Quick' });
    await expect(bar.getByRole('link', { name: 'Requests' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    // The last thing on the page can be scrolled fully above the fixed bar.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const footerLink = await page.getByRole('link', { name: 'System status' }).boundingBox();
    const barBox = await bar.boundingBox();
    expect(footerLink!.y + footerLink!.height).toBeLessThanOrEqual(barBox!.y + 1);
  });

  test('keyboard: the confirm dialog keeps focus inside and Escape returns it', async ({
    page,
  }) => {
    const id = await postRequest(customer, catalog);
    await postQuote(ada, id, 500_000);
    await loginViaUi(page, customer);
    await page.goto(`/requests/${id}`);
    const choose = page.getByRole('button', { name: `Choose ${ada.displayName}` });
    await choose.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      const outside = await page.evaluate(() => {
        const active = document.activeElement;
        return Boolean(active && active !== document.body && !active.closest('dialog'));
      });
      expect(outside, 'focus must not reach the page behind the dialog').toBe(false);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(choose).toBeFocused();
  });

  test('reduced motion: animations are switched off', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const animation = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.className = 'animate-spin';
      document.body.append(probe);
      return getComputedStyle(probe).animationName;
    });
    expect(animation).toBe('none');
  });

  test('the production build breaks no Content-Security-Policy rule, dialog and fonts included', async ({
    page,
  }) => {
    const blocked: string[] = [];
    await page.exposeFunction('reportCsp', (entry: string) => blocked.push(entry));
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) => {
        void (window as unknown as { reportCsp: (s: string) => void }).reportCsp(
          `${location.pathname}: ${e.violatedDirective} ${e.blockedURI}`,
        );
      });
    });
    const id = await postRequest(customer, catalog);
    const late = await createApprovedAssistant(admin, {
      displayName: 'Cleo Csp',
      cityIds: [catalog.cityA.id],
      taskIds: [catalog.hold.id],
    });
    await postQuote(late, id, 300_000);
    await loginViaUi(page, customer);
    for (const path of ['/', '/assistants', '/requests/new', '/requests', `/requests/${id}`]) {
      await page.goto(path);
      await expect(page.locator('h1').first()).toBeVisible();
    }
    await page.getByRole('button', { name: `Choose ${late.displayName}` }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    // The fonts are served by this origin and really load.
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
    });
    expect(fonts.join()).toMatch(/Figtree/);
    expect(fonts.join()).toMatch(/Bricolage/);
    expect(blocked, blocked.join('\n')).toEqual([]);
    await suspend(admin, late);
  });

  test('missing pages still answer 404, even with loading screens in place', async ({ page }) => {
    await loginViaUi(page, customer);
    for (const path of [
      '/requests/00000000-0000-4000-8000-000000000000',
      '/assistants/nobody-here-000000',
    ]) {
      expect((await page.goto(path))?.status(), path).toBe(404);
    }
  });
});
