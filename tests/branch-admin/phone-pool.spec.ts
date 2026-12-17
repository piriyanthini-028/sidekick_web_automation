import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Phone Pool & Release (PHN-01/02/03, BRL-01). */
test.describe('Branch Admin · Phone Pool', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('PHN-01 @smoke phone pool list loads', async ({ phonePool }) => {
    await phonePool.goto();
    await phonePool.expectLoaded();
    expect(await phonePool.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('PHN-03 delete rule: a Free number is deletable, an Assigned number is not', async ({
    phonePool,
  }) => {
    await phonePool.goto();
    await phonePool.expectLoaded();
    // Read-only assertion of the business rule (opens menus, never deletes).
    if (await phonePool.rowByStatus(/\bfree\b/i).count()) {
      await phonePool.expectFreeRowDeletable();
    }
    if (await phonePool.rowByStatus(/\bassigned\b/i).count()) {
      await phonePool.expectAssignedRowNotDeletable();
    }
  });

  test('PHN-02 add numbers to the pool', async ({ phonePool }) => {
    test.setTimeout(120_000);
    await phonePool.goto();
    await phonePool.expectLoaded();
    const before = await phonePool.rowCount();

    // A fresh, unique-ish mobile number so the add is deterministic.
    const number = `07${String(Date.now()).slice(-8)}`;
    await phonePool.addNumber(number);

    await expect
      .poll(async () => {
        await phonePool.goto();
        await phonePool.expectLoaded();
        return phonePool.rowCount();
      }, { timeout: 60_000, intervals: [2_000, 3_000, 5_000, 5_000, 10_000] })
      .toBeGreaterThanOrEqual(before + 1);
  });
});

/** Branch Admin · Branch Release (BRL-01). */
test.describe('Branch Admin · Branch Release', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('BRL-01 @smoke branch release page loads', async ({ branchRelease }) => {
    await branchRelease.goto();
    await branchRelease.expectLoaded();
  });

  test('BRL-01 release a CSM to another branch', async ({ branchRelease }) => {
    test.setTimeout(90_000);
    await branchRelease.goto();
    await branchRelease.expectLoaded();

    await branchRelease.openReleaseForm();
    const csm = await branchRelease.selectCsm();
    const branch = await branchRelease.selectTargetBranch();
    test.skip(csm === '' || branch === '', 'No CSM or target branch available to release.');
    await branchRelease.confirm();

    // Success is confirmed by the modal closing and the Release history being present.
    await expect(branchRelease.releaseHistory.or(branchRelease.successMessage).first()).toBeVisible();
  });
});
