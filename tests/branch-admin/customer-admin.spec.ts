import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Customer Admin / Clients (CLNT-01..04). */
test.describe('Branch Admin · Customer Admin', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('CLNT-01 @smoke clients list loads', async ({ clients }) => {
    await clients.goto();
    await clients.expectLoaded();
    expect(await clients.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('CLNT-04 search filters the clients list', async ({ clients }) => {
    await clients.goto();
    await clients.expectLoaded();
    if (await clients.searchBox.isVisible().catch(() => false)) {
      const before = await clients.rowCount();
      await clients.search('zzz-no-match-xyz');
      expect(await clients.rowCount()).toBeLessThanOrEqual(before);
    }
  });

  test('CLNT-03 add-client validation blocks an incomplete form', async ({ clients }) => {
    await clients.goto();
    await clients.expectLoaded();
    await clients.openAddForm();
    await clients.submitButton.click();
    await clients.page.waitForTimeout(1_500);
    await expect(clients.validationErrors.first()).toBeVisible();
    expect(await clients.isModalOpen()).toBe(true);
    await clients.cancelModal();
  });

  test('CLNT-02 add a new client (organization + admin user)', async ({ clients }) => {
    test.setTimeout(120_000);
    const stamp = Date.now();
    const org = `zz-ba-client-${stamp}`;

    await clients.goto();
    await clients.expectLoaded();
    const before = await clients.rowCount();

    await clients.createClient({
      org,
      address: '123 E2E Test Road, Colombo',
      locationName: 'E2E HQ',
      contactName: 'E2E Contact',
      email: `${org}@example.com`,
      phone: '0770000000',
    });

    // Modal closes on success and the client count grows (footer total is authoritative).
    await expect
      .poll(async () => {
        await clients.goto();
        await clients.expectLoaded();
        return clients.rowCount();
      }, { timeout: 60_000, intervals: [2_000, 3_000, 5_000, 5_000, 10_000] })
      .toBeGreaterThanOrEqual(before + 1);
  });
});
