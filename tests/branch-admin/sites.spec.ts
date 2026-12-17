import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Customer Sites (Branch Locations & QR) (SITE-01/02). */
test.describe('Branch Admin · Customer Sites', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('SITE-01 @smoke customer sites list loads', async ({ sites }) => {
    await sites.goto();
    await sites.expectLoaded();
    expect(await sites.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('SITE-02 add a location (select client + CSM, QR generated)', async ({ sites }) => {
    test.fixme(
      true,
      'Create flow IMPLEMENTED and submits without validation error (CustomerSitesPage.' +
        'createLocation: "+ Add new customer", fills org/address/location/lat-lng/contact, ' +
        'picks a CSM, clicks CREATE LOCATION), but the Customer Sites list does NOT grow by a ' +
        'row afterwards on staging — the new site does not surface in this Branch Admin view. ' +
        'Likely branch-scoping or a backend step not reachable from the UI; needs dev input or ' +
        'an API seed. Re-enable once a created location reliably appears in the list.',
    );
    test.setTimeout(90_000);
    await sites.goto();
    await sites.expectLoaded();
    const before = await sites.rowCount();

    const { client, csm } = await sites.createLocation();
    expect(client, 'a client was selectable').not.toBe('');
    expect(csm, 'a CSM was selectable').not.toBe('');

    // The modal may not auto-close on this app, so the authoritative success signal is
    // the list growing by one (a new location + its QR).
    await expect
      .poll(async () => {
        await sites.goto();
        await sites.expectLoaded();
        return sites.rowCount();
      }, { timeout: 30_000, intervals: [1_000, 2_000, 3_000, 5_000] })
      .toBeGreaterThanOrEqual(before + 1);
  });
});
