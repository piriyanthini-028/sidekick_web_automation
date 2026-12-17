import { test, expect } from '../../../fixtures/base';

/**
 * Security Branch Management  —  maps to ADM_016 (create), ADM_017 (edit),
 * ADM_018 (data validation).
 *
 * Records accumulate on staging by design (no cleanup). The create form shows no
 * field-level validation text, so the empty / invalid cases assert the important,
 * observable invariant: the modal stays open and NO new row is created.
 */
test.describe('Security Branch Management', () => {
  const stamp = () => Date.now();

  test('@smoke security branches list page loads', async ({ securityBranches }) => {
    await securityBranches.goto();
    await securityBranches.expectLoaded();
    // Headers are displayed uppercase via CSS; the accessible names are proper-case.
    for (const col of ['Branch', 'Code', 'Address', 'Branch Manager', 'Actions']) {
      await expect(
        securityBranches.grid.getByRole('columnheader', { name: col, exact: true }),
      ).toBeVisible();
    }
  });

  test('ADM_016 create security branch with valid details', async ({ securityBranches }) => {
    await securityBranches.goto();
    await securityBranches.expectLoaded();
    const before = await securityBranches.rowCount();

    const s = stamp();
    const name = `zz-sec-branch-${s}`;
    await securityBranches.createBranch({
      branchName: name,
      branchCode: `${s}`.slice(-5),
      address: 'Nallur, Jaffna',
      managerName: 'Kumar Raj',
      managerEmail: `zz-sec-${s}@example.com`,
      managerPhone: '0771234567',
      managerPassword: 'Test@1234',
    });

    // Modal closed and the total grew (>= 1; sibling tests may create concurrently on
    // this shared platform).
    await expect.poll(() => securityBranches.rowCount()).toBeGreaterThanOrEqual(before + 1);
    // Newest branch is shown (grid is newest-first, so it lands on page 1).
    await expect(securityBranches.rowByName(name)).toBeVisible();
  });

  test('ADM_016 empty submit creates no branch and keeps the form open', async ({
    securityBranches,
  }) => {
    await securityBranches.goto();
    await securityBranches.expectLoaded();
    const before = await securityBranches.rowCount();

    await securityBranches.openCreate(); // open, fill nothing
    await securityBranches.saveButton.click();
    await securityBranches.page.waitForTimeout(1000);

    expect(await securityBranches.isModalOpen()).toBe(true); // blocked, still open
    await securityBranches.cancelModal();
    expect(await securityBranches.rowCount()).toBe(before); // nothing created
  });

  test('ADM_017 edit modal opens prefilled with the branch details', async ({
    securityBranches,
  }) => {
    await securityBranches.goto();
    await securityBranches.expectLoaded();

    // Create a branch to edit (keeps the test self-contained).
    const s = stamp();
    const name = `zz-sec-edit-${s}`;
    await securityBranches.createBranch({
      branchName: name,
      branchCode: `${s}`.slice(-5),
      address: 'Original Address',
      managerName: 'Edit Mgr',
      managerEmail: `zz-sec-edit-${s}@example.com`,
      managerPhone: '0771234567',
      managerPassword: 'Test@1234',
    });
    await expect(securityBranches.rowByName(name)).toBeVisible();

    await securityBranches.openEditByName(name);
    // The Edit modal holds Branch Name, Branch Code and Address (Manager is unchanged
    // and not shown), each prefilled with the current value.
    await expect(securityBranches.page.getByText('Edit Security Branch')).toBeVisible();
    await expect(securityBranches.modal.getByRole('textbox', { name: 'Branch Name *' })).toHaveValue(
      name,
    );
    await expect(securityBranches.modal.getByRole('textbox', { name: 'Address *' })).toHaveValue(
      'Original Address',
    );
  });

  // --- App bug: the Update Branch action does not submit. ---
  test('ADM_017 edit security branch updates its details', async () => {
    test.fixme(
      true,
      "Verified against staging: on Edit Security Branch the 'Update Branch' button is " +
        'enabled but clicking it does nothing — no request is sent (the button never shows ' +
        'SAVING…), the modal never closes, and the changed Branch Name / Address is not ' +
        'persisted. The edit modal itself opens correctly prefilled (covered by the test ' +
        'above). Looks like a broken submit handler on the edit form — an app-side bug.',
    );
  });

  test('ADM_018 invalid email / duplicate email is not saved', async ({ securityBranches }) => {
    await securityBranches.goto();
    await securityBranches.expectLoaded();

    // First create a valid branch whose manager email we will later duplicate.
    const s = stamp();
    const email = `zz-sec-dup-${s}@example.com`;
    await securityBranches.createBranch({
      branchName: `zz-sec-dup-${s}`,
      branchCode: `${s}`.slice(-5),
      address: 'Addr',
      managerName: 'Dup Mgr',
      managerEmail: email,
      managerPhone: '0771234567',
      managerPassword: 'Test@1234',
    });
    const before = await securityBranches.rowCount();

    // Invalid email → must not be saved.
    await securityBranches.openCreate({
      branchName: `zz-sec-bad-${stamp()}`,
      address: 'Addr',
      managerName: 'Bad Mgr',
      managerEmail: 'bademail',
      managerPassword: 'Test@1234',
    });
    await securityBranches.saveButton.click();
    await securityBranches.page.waitForTimeout(1200);
    expect(await securityBranches.isModalOpen()).toBe(true);
    await securityBranches.cancelModal();

    // Duplicate manager email → must not be saved.
    await securityBranches.openCreate({
      branchName: `zz-sec-dup2-${stamp()}`,
      address: 'Addr',
      managerName: 'Dup2 Mgr',
      managerEmail: email,
      managerPassword: 'Test@1234',
    });
    await securityBranches.saveButton.click();
    await securityBranches.page.waitForTimeout(1200);
    expect(await securityBranches.isModalOpen()).toBe(true);
    await securityBranches.cancelModal();

    expect(await securityBranches.rowCount()).toBe(before); // neither was saved
  });
});
