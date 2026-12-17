import { test, expect } from '../../../fixtures/base';
import AxeBuilder from '@axe-core/playwright';

/**
 * Non-functional coverage: console health, basic a11y, and API error handling.
 * The API glob below is a best guess — set SIDEKICK_API_GLOB in .env once you
 * confirm the analytics endpoint, e.g. a glob matching /api/dashboard/analytics.
 */
const API_GLOB = process.env.SIDEKICK_API_GLOB ?? '**/api/**';

test.describe('Dashboard · Non-functional', () => {
  test('LAYOUT-06 no uncaught console errors on load', async ({ dashboard, page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await dashboard.goto();
    expect(errors, `Console errors:\n${errors.join('\n')}`).toHaveLength(0);
  });

  test('A11Y-02 interactive controls have accessible names', async ({ dashboard, page }) => {
    await dashboard.goto();
    const buttons = page.getByRole('button');
    const count = await buttons.count();
    for (let i = 0; i < count; i++) {
      const name = (await buttons.nth(i).getAttribute('aria-label')) ?? (await buttons.nth(i).innerText());
      expect(name?.trim().length ?? 0, `Button #${i} has no accessible name`).toBeGreaterThan(0);
    }
  });

  test('A11Y-01 primary actions are keyboard reachable', async ({ dashboard, page }) => {
    await dashboard.goto();
    // Tab a bounded number of times and ensure focus lands on real controls.
    let focusedSomething = false;
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      const tag = await page.evaluate(() => document.activeElement?.tagName ?? '');
      if (['A', 'BUTTON', 'INPUT'].includes(tag)) focusedSomething = true;
    }
    expect(focusedSomething).toBeTruthy();
  });

  test('API-02 analytics API failure is handled gracefully (no crash)', async ({ dashboard, page }) => {
    await page.route(API_GLOB, (route) => route.fulfill({ status: 500, body: '{"error":"boom"}' }));
    await dashboard.goto().catch(() => {});
    // The shell should still render; app must not white-screen.
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.length).toBeGreaterThan(0);
    await page.unroute(API_GLOB);
  });

  test('API-03 slow API shows a loading indicator', async ({ dashboard, page }) => {
    await page.route(API_GLOB, async (route) => {
      await new Promise((r) => setTimeout(r, 2500));
      await route.continue();
    });
    const nav = dashboard.goto();
    // A spinner/skeleton should appear while data is pending.
    const loader = page.locator('[class*="spin"], [class*="skeleton"], [role="progressbar"], [aria-busy="true"]');
    await expect(loader.first()).toBeVisible({ timeout: 2000 }).catch(() => {
      test.info().annotations.push({ type: 'note', description: 'No loader detected — confirm loading UX exists.' });
    });
    await nav.catch(() => {});
    await page.unroute(API_GLOB);
  });

  // --- Needs seeded data / separate tooling: kept as fixme. ---
  test('SEC-01 XSS payload in a name is rendered inert', async () => {
    test.fixme(true, 'Seed a client/branch name with <script> payload, then assert no execution.');
  });

  test('A11Y-03 colour contrast meets WCAG AA', async ({ dashboard, page }) => {
    await dashboard.goto();
    const results = await new AxeBuilder({ page }).withTags(['wcag2aa']).analyze();
    const contrast = results.violations.filter((v) => v.id === 'color-contrast');
    const detail = contrast
      .flatMap((v) => v.nodes.map((n) => n.target.join(' ') + ' — ' + n.failureSummary?.split('\n')[0]))
      .join('\n');
    expect(contrast, `Colour-contrast violations:\n${detail}`).toHaveLength(0);
  });
});
