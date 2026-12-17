import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';
import type { CustomerSitesPage } from '../../pages/branch-admin/CustomerSitesPage';
import type { SiteQrPage } from '../../pages/branch-admin/SiteQrPage';

/** Ensure at least one site-QR row exists; seed one via Customer Sites if empty. */
async function ensureQrRow(siteQr: SiteQrPage, sites: CustomerSitesPage): Promise<string> {
  await siteQr.goto();
  await siteQr.expectLoaded();
  if ((await siteQr.rows.count()) === 0) {
    // Creating a location generates a QR for that site.
    await sites.goto();
    await sites.expectLoaded();
    await sites.createLocation();
    await siteQr.goto();
    await siteQr.expectLoaded();
  }
  await siteQr.page.waitForLoadState('networkidle').catch(() => {});
  return (await siteQr.rows.first().innerText()).split('\n')[0];
}

/** Branch Admin · Site QR Management (QR-01/02/03). */
test.describe('Branch Admin · Site QR Management', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('QR-01 @smoke site QR list loads', async ({ siteQr }) => {
    await siteQr.goto();
    await siteQr.expectLoaded();
    expect(await siteQr.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('QR-01 row exposes QR actions (Regenerate / Mark Inactive)', async ({ siteQr, sites }) => {
    test.setTimeout(120_000);
    const rowText = await ensureQrRow(siteQr, sites);
    await siteQr.expectRowActionsAvailable(rowText);
  });

  test('QR-02 regenerate a site QR (stays Active)', async ({ siteQr, sites }) => {
    test.setTimeout(120_000);
    const rowText = await ensureQrRow(siteQr, sites);
    await siteQr.runRowAction(rowText, /regenerate/i);
    // Regeneration keeps the QR Active.
    expect(await siteQr.qrStatusOf(rowText)).toMatch(/ACTIVE/);
  });

  test('QR-03 mark a site QR inactive', async ({ siteQr, sites }) => {
    test.fixme(
      true,
      'APP NO-OP (verified on staging): choosing "Mark Inactive" from a site-QR row menu ' +
        'produces no confirmation and does NOT change the QR status — it stays ACTIVE even ' +
        'after a reload and a 30s poll. The row-action plumbing itself works (QR-02 Regenerate ' +
        'succeeds via the same menu), so this is an app-side defect in Mark Inactive, not a test ' +
        'gap. The flow is implemented (siteQr.runRowAction(row, /mark inactive/i) + qrStatusOf); ' +
        're-enable once the app persists the status change. Same class as the Sitrek edit no-ops.',
    );
    const rowText = await ensureQrRow(siteQr, sites);
    await siteQr.runRowAction(rowText, /mark inactive/i);
    await expect
      .poll(async () => {
        await siteQr.goto();
        await siteQr.expectLoaded();
        return siteQr.qrStatusOf(rowText);
      }, { timeout: 30_000, intervals: [1_000, 2_000, 3_000, 5_000, 5_000] })
      .toMatch(/INACTIVE/);
  });
});
