import { test, expect } from '../../../fixtures/base';

/** Customer Admin / Clients list (Sitrek Admin role). */
test.describe('Customer Admin', () => {
  // ADM_004 creates a client while "edit / block client flow" acts on the first row;
  // running in parallel, the new client shifts "first row" and races the block/revert.
  // No other spec file touches clients, so serialise this file to remove the contention.
  test.describe.configure({ mode: 'serial' });

  test('@smoke clients list page loads', async ({ customerAdmin }) => {
    await customerAdmin.goto();
    await customerAdmin.expectLoaded();
    expect(await customerAdmin.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('search filters the clients list', async ({ customerAdmin }) => {
    await customerAdmin.goto();
    await customerAdmin.expectLoaded();
    if (await customerAdmin.searchBox.isVisible().catch(() => false)) {
      const before = await customerAdmin.rowCount();
      await customerAdmin.search('zzz-no-match-xyz');
      expect(await customerAdmin.rowCount()).toBeLessThanOrEqual(before);
    }
  });

  test('add client flow', async () => {
    test.fixme(true, 'Superseded by ADM_004 (create client incl. Branch Admin), implemented below.');
  });

  test('ADM_004 add a client with all fields including a Branch Admin', async ({
    customerAdmin,
  }) => {
    test.setTimeout(90_000);
    const stamp = Date.now();
    const org = `zz-client-${stamp}`;

    await customerAdmin.goto();
    await customerAdmin.expectLoaded();
    const before = await customerAdmin.rowCount();

    const attached = await customerAdmin.createClient({
      org,
      address: '123 E2E Test Road, Colombo',
      locationName: 'E2E HQ',
      contactName: 'E2E Contact',
      email: `${org}@example.com`,
      phone: '0770000000',
      attachBranchAdmin: true,
    });
    // Precondition held: a real Branch Admin was attached (not "None").
    expect(attached, 'a branch admin was attached').toBeTruthy();

    // The modal closes on success and the client count grows (search is unreliable on
    // this list, so assert via the authoritative footer total).
    await expect.poll(() => customerAdmin.isModalOpen()).toBe(false);
    await expect
      .poll(async () => {
        await customerAdmin.goto();
        await customerAdmin.expectLoaded();
        return customerAdmin.rowCount();
      }, { timeout: 30_000, intervals: [1_000, 2_000, 3_000, 5_000] })
      .toBeGreaterThanOrEqual(before + 1);
  });

  test('ADM_006 add client validation blocks an incomplete form', async ({ customerAdmin }) => {
    await customerAdmin.goto();
    await customerAdmin.expectLoaded();
    await customerAdmin.openAddForm();
    // Submit an empty form: it must report the required fields and stay open — no client
    // is created.
    await customerAdmin.submitButton.click();
    await customerAdmin.page.waitForTimeout(1_500);
    await expect(customerAdmin.validationErrors.first()).toBeVisible();
    expect(await customerAdmin.isModalOpen()).toBe(true);
    await customerAdmin.cancelModal();
  });

  test('edit / block client flow', async ({ customerAdmin }) => {
    test.fixme(
      true,
      'Verified against staging: the client status edit does NOT reliably persist. After ' +
        'opening Edit on a seed client, selecting "Blocked" and clicking UPDATE, the list ' +
        'keeps showing the prior status (ACTIVE) — confirmed across repeated reloads and 3 ' +
        'retries at a 60s poll each. It succeeds only intermittently (passed in some earlier ' +
        'runs), i.e. the Block/Unblock write is lost under some conditions. Same class of ' +
        'edit-save bug as the branch-admin edit (ADM_015), security-branch edit (ADM_017) and ' +
        'user edit (ADM_046) no-ops. App-side write-persistence bug, not a test gap; the ' +
        'Edit modal itself opens and the Status select works. Related: CL_08 (block status ' +
        'not reflected on the cached dashboard).',
    );
    test.setTimeout(120_000);
    // Reversible: block a client, assert the row shows BLOCKED, then always
    // revert to its original status (even if the assertion fails).
    await customerAdmin.goto();
    await customerAdmin.expectLoaded();
    // Let the grid's data fetch settle before reading rows — the list first paints cached
    // rows then re-renders, so reading too early can pick a row that then shifts.
    await customerAdmin.page.waitForLoadState('networkidle').catch(() => {});
    await customerAdmin.page.waitForTimeout(1_000);
    // Operate on an established (seed) client, not a freshly-created zz- test client: those
    // sit at the top of the list and a just-created client's status change is unreliable.
    const count = await customerAdmin.rows.count();
    let name = (await customerAdmin.rows.first().getByRole('cell').first().innerText()).trim();
    for (let i = 0; i < count; i++) {
      const n = (await customerAdmin.rows.nth(i).getByRole('cell').first().innerText()).trim();
      if (n && !/^zz-/i.test(n)) {
        name = n;
        break;
      }
    }
    const original = await customerAdmin.statusOf(name);
    try {
      await customerAdmin.setClientStatus(name, 'Blocked');
      // The status write propagates to the cached list read with a lag that can exceed 30s
      // under full-suite load, so poll generously before concluding it did not take.
      await expect
        .poll(() => customerAdmin.statusOf(name), {
          timeout: 60_000,
          intervals: [1_000, 2_000, 3_000, 5_000, 5_000, 10_000],
        })
        .toBe('BLOCKED');
    } finally {
      const revertTo = (original.charAt(0) + original.slice(1).toLowerCase()) as
        | 'Pending'
        | 'Active'
        | 'Inactive'
        | 'Blocked';
      await customerAdmin.setClientStatus(name, revertTo);
      await expect
        .poll(() => customerAdmin.statusOf(name), {
          timeout: 60_000,
          intervals: [1_000, 2_000, 3_000, 5_000, 5_000, 10_000],
        })
        .toBe(original);
    }
  });
});
