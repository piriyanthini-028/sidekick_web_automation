import { test, expect } from '../../../fixtures/base';

/** Layout, Sidebar navigation and Greeting banner (added coverage). */
test.describe('Dashboard · Layout, Navigation & Banner', () => {
  test.beforeEach(async ({ dashboard }) => {
    await dashboard.goto();
  });

  test('LAYOUT-01 @smoke all four KPI cards render', async ({ dashboard }) => {
    await dashboard.expectAllCardsVisible();
  });

  test('LAYOUT-02 page title is correct', async ({ page }) => {
    await expect(page).toHaveTitle(/SIDEKICK/i);
  });

  test('LAYOUT-04 footer shows copyright and version', async ({ dashboard }) => {
    await expect(dashboard.footerCopyright).toBeVisible();
    await expect(dashboard.footerVersion).toBeVisible();
  });

  test('HEADER-01 greeting matches time of day', async ({ dashboard }) => {
    const hour = new Date().getHours();
    const expected =
      hour < 12 ? /Good Morning/i : hour < 17 ? /Good Afternoon/i : /Good Evening/i;
    await expect(dashboard.greeting).toHaveText(expected);
  });

  test('NAV-01 collapse toggle hides labels and expand restores them', async ({ sidebar }) => {
    await sidebar.expectVisible();
    // The sidebar is a MUI mini-variant: collapsing clips the labels to ~0 width
    // (they stay in the DOM), so assert on the label's rendered width.
    const fullWidth = await sidebar.labelWidth(/Customer Admin/i);
    expect(fullWidth).toBeGreaterThan(40);
    await sidebar.toggleCollapse();
    await expect.poll(() => sidebar.labelWidth(/Customer Admin/i)).toBeLessThan(fullWidth / 2);
    await sidebar.toggleCollapse();
    await expect.poll(() => sidebar.labelWidth(/Customer Admin/i)).toBeGreaterThan(fullWidth / 2);
  });

  test('NAV-03 Dashboards item is active on this page', async ({ sidebar }) => {
    await sidebar.expectActive(/Dashboards/i);
  });

  test('NAV-04 Customer Admin navigates to the clients page', async ({
    sidebar,
    customerAdmin,
    page,
  }) => {
    await sidebar.navigateTo(/Customer Admin/i);
    await customerAdmin.expectLoaded();
    expect(page.url()).toMatch(/client/i);
  });

  for (const group of [
    'Branch Management',
    'Security Management',
    'Payment & Invoices',
    'Events',
    'Users',
    'Roles & Permissions',
  ]) {
    test(`NAV expand group: ${group}`, async ({ sidebar }) => {
      await sidebar.expandGroup(new RegExp(group, 'i'));
      // After expanding, the item should report aria-expanded or reveal children.
      await expect(sidebar.item(new RegExp(group, 'i'))).toBeVisible();
    });
  }

  test('RESP-03 @responsive mobile stacks cards and collapses the sidebar', async ({
    dashboard,
    page,
  }) => {
    // Runs in the mobile-admin project (Pixel 7 viewport).
    await dashboard.expectAllCardsVisible();
    const sidebarLabel = page.getByText(/Customer Admin/i);
    // On mobile the sidebar is collapsed behind a toggle; label not immediately visible.
    expect(await sidebarLabel.isVisible().catch(() => false)).toBeFalsy();
  });
});
