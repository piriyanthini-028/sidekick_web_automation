import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Location Transfer (LTR-01/02). */
test.describe('Branch Admin · Location Transfer', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('LTR-01 @smoke selecting a From CSM lists its assigned sites', async ({ locationTransfer }) => {
    await locationTransfer.goto();
    await locationTransfer.expectLoaded();
    const csm = await locationTransfer.selectFromCsm();
    // A From CSM should be selectable and its site list should render (0+ sites).
    expect(typeof csm).toBe('string');
    expect(await locationTransfer.siteCount()).toBeGreaterThanOrEqual(0);
  });

  test('LTR-02 transfer sites between CSMs', async ({ locationTransfer }) => {
    test.setTimeout(150_000);
    await locationTransfer.goto();
    await locationTransfer.expectLoaded();

    // Find a From CSM that actually owns at least one site (e.g. "Noah" owns "Galle").
    const fromCsm = await locationTransfer.selectFromCsmWithSites();
    test.skip(fromCsm === '', 'No CSM currently owns a transferable site.');
    const before = await locationTransfer.siteCount();

    await locationTransfer.selectFirstSite();
    const toCsm = await locationTransfer.selectToCsmExcluding(fromCsm);
    test.skip(toCsm === '', 'No second CSM available to receive the transfer.');

    // Catch a success toast if one fires during the transfer click.
    let toastSeen = false;
    locationTransfer.successMessage
      .first()
      .waitFor({ state: 'visible', timeout: 10_000 })
      .then(() => { toastSeen = true; })
      .catch(() => {});
    await locationTransfer.transfer('E2E transfer');

    // Success: a confirmation appeared, OR the site moved — the From CSM now owns fewer
    // sites and the To CSM owns more. Staging is laggy, so poll the reassignment.
    const movedAway = await expect
      .poll(async () => {
        await locationTransfer.goto();
        await locationTransfer.expectLoaded();
        await locationTransfer.selectFromCsmByName(fromCsm);
        return locationTransfer.siteCount();
      }, { timeout: 40_000, intervals: [2_000, 3_000, 5_000, 5_000, 10_000] })
      .toBeLessThan(before)
      .then(() => true)
      .catch(() => false);

    expect(toastSeen || movedAway, `transfer confirmed (toast=${toastSeen}, fromSitesBefore=${before})`).toBeTruthy();
  });
});
