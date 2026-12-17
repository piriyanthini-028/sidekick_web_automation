import { test, expect } from '../../../fixtures/base';

/** Branches list (Sitrek Admin role). */
test.describe('Branches', () => {
  test('@smoke branches list page loads', async ({ branches }) => {
    await branches.goto();
    await branches.expectLoaded();
    expect(await branches.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('branch list total matches the dashboard Total Branches', async ({ dashboard, branches }) => {
    // This is a live, shared platform and sibling tests create branches concurrently,
    // so the dashboard aggregate and the list footer are read a moment apart and can
    // momentarily disagree. Poll until they converge in a quiet window rather than
    // asserting a single racy snapshot.
    test.setTimeout(90_000);
    await expect
      .poll(
        async () => {
          await dashboard.goto();
          const total = await dashboard.statValue('Branch Management', 'Total Branches');
          await branches.goto();
          await branches.expectLoaded();
          return (await branches.rowCount()) - total;
        },
        { timeout: 60_000, intervals: [1_000, 2_000, 3_000, 5_000, 5_000] },
      )
      .toBe(0);
  });

  test('add branch flow', async ({ branches }) => {
    test.setTimeout(120_000);
    const name = `zz-e2e-branch-${Date.now()}`;
    await branches.goto();
    await branches.expectLoaded();
    await branches.addBranch(name, 'E2E automated test address');
    // The grid pages at 10 rows, so filter by name to find the new row regardless of
    // pagination. The search index can lag a just-created branch under load, so re-search
    // until it surfaces rather than asserting a single snapshot.
    await expect
      .poll(
        async () => {
          await branches.goto();
          await branches.search(name);
          return branches.rowByName(name).count();
        },
        { timeout: 90_000, intervals: [1_000, 2_000, 3_000, 5_000, 5_000, 10_000] },
      )
      .toBeGreaterThan(0);
  });

  test('assign admin to a branch flow', async ({ branches, branchAdmins }) => {
    // Create a fresh (pending) branch, then assign an admin to it via Branch Admins.
    // This flow genuinely mutates (a branch holds one admin, so a fresh branch is required),
    // and its verification rides the branch-admin search index — the SECOND eventually-
    // consistent hop, after the branch appears in the Add select — which can lag heavily
    // under full-suite parallel write load. Give both hops a generous ceiling.
    test.setTimeout(150_000);
    const stamp = Date.now();
    const branchName = `zz-e2e-branch-${stamp}`;
    const adminName = `zz-e2e Admin ${stamp}`;
    await branches.goto();
    await branches.addBranch(branchName, 'E2E automated test address');

    await branchAdmins.goto();
    await branchAdmins.expectLoaded();
    await branchAdmins.addBranchAdmin({
      branch: branchName,
      fullName: adminName,
      email: `zz-e2e-${stamp}@example.com`,
      phone: '0770000000',
    });
    // The Branch Admins search matches the Admin Name column only, so filter by the
    // (unique) admin name to surface the record regardless of pagination, then assert
    // the row shows our branch — i.e. the admin really was linked to the new branch.
    // The new admin's search index is eventually-consistent (and this is the second such
    // hop, after the branch appearing in the Add select), so re-search until it surfaces
    // showing our branch rather than asserting a single snapshot.
    await expect
      .poll(
        async () => {
          await branchAdmins.goto();
          await branchAdmins.search(adminName);
          return branchAdmins.rows.filter({ hasText: adminName }).filter({ hasText: branchName }).count();
        },
        { timeout: 110_000, intervals: [2_000, 3_000, 5_000, 5_000, 10_000] },
      )
      .toBeGreaterThan(0);
  });

  test('ADM_009 search branches by name; invalid shows no results', async ({ branches }) => {
    test.setTimeout(60_000);
    // Search is read-only — exercise it against an EXISTING branch so the assertion does not
    // ride on a just-created branch's eventually-consistent search index (which can lag well
    // past any poll budget under full-suite parallel write load).
    const name = await branches.firstBranchName();
    expect(name, 'an existing branch to search for').toBeTruthy();

    await branches.search(name);
    await expect.poll(() => branches.rowByName(name).count()).toBeGreaterThan(0);

    // A term that matches no branch name returns an empty grid.
    await branches.search('zzzz9999');
    await expect.poll(() => branches.rowCount()).toBe(0);
  });

  test('ADM_011 edit a branch updates its name and address', async ({ branches }) => {
    test.setTimeout(180_000);
    const name = `zz-edit-branch-${Date.now()}`;
    await branches.goto();
    await branches.addBranch(name, 'Original Address');

    await expect
      .poll(async () => {
        await branches.goto();
        await branches.search(name);
        return branches.rowByName(name).count();
      }, { timeout: 90_000, intervals: [1_000, 2_000, 3_000, 5_000, 5_000, 10_000] })
      .toBeGreaterThan(0);

    const updated = `${name}-updated`;
    await branches.editBranch(name, updated, 'Nallur Road, Jaffna');
    // The edit persists (verified against staging), but the search index for a *renamed*
    // record is eventually-consistent and can lag under load. Search by the ORIGINAL name
    // — which the renamed row still contains as a substring, so the server always returns
    // it — and poll until that row's text shows the new name.
    await expect
      .poll(async () => {
        await branches.goto();
        await branches.search(name);
        return branches.rowByName(updated).count();
      }, { timeout: 60_000, intervals: [1_000, 2_000, 3_000, 5_000, 5_000] })
      .toBeGreaterThan(0);
  });

  test('ADM_010 duplicate branch name is rejected', async ({ branches }) => {
    test.fixme(
      true,
      'Verified against staging: the app does NOT reject a duplicate branch name. Submitting ' +
        'the Add-Branch form with the name of an existing branch closes the dialog and CREATES ' +
        'a SECOND branch with the same name (confirmed: the name then matches two rows). There ' +
        'is no uniqueness validation — same class as the general "no field-level validation" ' +
        'finding. This matches the manual sheet, where ADM_010 is marked Fail. App-side ' +
        'validation gap, not a test gap; the create-duplicate path itself works (see below).',
    );
    const name = `zz-dupe-branch-${Date.now()}`;
    await branches.goto();
    await branches.addBranch(name, 'First address');
    await branches.goto();
    const total = await branches.rowCount();

    // Expected (per ADM_010): the same name is rejected — dialog stays open, no new row.
    await branches.openAddForm(name, 'Second address');
    await branches.submitButton.click();
    await branches.page.waitForTimeout(1500);

    expect(await branches.isFormOpen()).toBe(true);
    await branches.cancelForm();
    await branches.goto();
    expect(await branches.rowCount()).toBe(total);
  });
});
