import { test, expect } from '../../../fixtures/base';
import { rate, round } from '../../../utils/helpers';

/** User Management card  —  maps to UM_01..UM_06. */
test.describe('Dashboard · User Management', () => {
  test.beforeEach(async ({ dashboard }) => {
    await dashboard.goto();
  });

  test('UM_01 @smoke card is displayed with all sections', async ({ dashboard }) => {
    const card = dashboard.card('User Management');
    await expect(card).toBeVisible();
    await expect(card.getByText('Total Users')).toBeVisible();
    await expect(card.getByText('Active', { exact: true })).toBeVisible();
    await expect(card.getByText(/Active User Rate/i)).toBeVisible();
    await expect(dashboard.viewAllUsersButton).toBeVisible();
  });

  test('UM_02 Active User Rate is calculated correctly', async ({ dashboard }) => {
    const total = await dashboard.statValue('User Management', 'Total Users');
    const active = await dashboard.statValue('User Management', 'Active');
    const shown = await dashboard.statPercent('User Management', 'Active User Rate');
    expect(round(shown, 0)).toBe(round(rate(active, total), 0));
  });

  test('UM_03 hover reveals recent users and hides on mouse-out', async ({ dashboard, page }) => {
    await dashboard.hoverRecentUsers();
    await expect(dashboard.recentUsersTooltip).toBeVisible();
    // Move the mouse away to a neutral area.
    await page.mouse.move(0, 0);
    await expect(dashboard.recentUsersTooltip).toBeHidden();
  });

  test('UM_04 @smoke View All Users navigates to the users list', async ({
    dashboard,
    users,
    page,
  }) => {
    const total = await dashboard.statValue('User Management', 'Total Users');
    await dashboard.viewAllUsersButton.click();
    await users.expectLoaded();
    expect(page.url()).toMatch(/user/i);
    // Count on the list should match the card's Total Users.
    expect(await users.rowCount()).toBe(total);
  });

  test('UM_06 recent-users hover with no extra users shows a clean empty state', async ({
    dashboard,
  }) => {
    // Non-destructive: tooltip must never render blank/broken when hovered.
    await dashboard.hoverRecentUsers();
    await expect(dashboard.recentUsersTooltip).toBeVisible();
    const txt = await dashboard.recentUsersTooltip.locator('xpath=..').innerText();
    expect(txt.trim().length).toBeGreaterThan(0);
  });

  // --- Mutating scenario kept as fixme. ---
  test('UM_05 card updates after deactivating a user', async () => {
    test.fixme(true, 'Mutating: deactivate user + revert via API seeding. See README.');
  });
});
