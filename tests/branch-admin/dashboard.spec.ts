import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Dashboard (DASH-01). */
test.describe('Branch Admin · Dashboard', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('DASH-01 @smoke analytics dashboard loads with summary cards', async ({ branchDashboard }) => {
    await branchDashboard.goto();
    await expect(branchDashboard.greeting).toBeVisible();
    await branchDashboard.expectAllCardsVisible();

    // Each card's counts should be real numbers (not blank/placeholder).
    const incidents = await branchDashboard.statValue('Incident Management', /total|incidents?/i).catch(() => NaN);
    const clients = await branchDashboard.statValue('Client & Organization', /clients?|total/i).catch(() => NaN);
    // At least one headline figure must parse to a number.
    expect([incidents, clients].some((n) => Number.isFinite(n))).toBeTruthy();
  });
});
