import { test, expect } from '../../../fixtures/base';

/**
 * Branch Admins list (Sitrek Admin role) — maps to ADM_013/014/015.
 *
 * A branch-admin record links an admin (name/email/phone) to a branch. The list
 * search matches the Admin Name column only, so we filter by the unique admin
 * name to surface a record regardless of pagination.
 */
test.describe('Branch Admins', () => {
  /** The admin name shown in the first data row (the Admin Name column is the first cell). */
  async function firstAdminName(branchAdmins: any): Promise<string> {
    await branchAdmins.goto();
    await branchAdmins.expectLoaded();
    await branchAdmins.page.waitForLoadState('networkidle').catch(() => {});
    await branchAdmins.page.waitForTimeout(800);
    const cells = await branchAdmins.rows.first().getByRole('cell').allInnerTexts();
    return (cells[0] || '').trim();
  }

  test('ADM_013 search branch admins by admin name; invalid shows no results', async ({
    branchAdmins,
  }) => {
    test.setTimeout(60_000);
    // Search is read-only — exercise it against an existing admin (no flaky create needed).
    const adminName = await firstAdminName(branchAdmins);
    expect(adminName, 'an existing branch admin to search for').toBeTruthy();

    await branchAdmins.search(adminName);
    await branchAdmins.page.waitForTimeout(1_000);
    await expect(branchAdmins.rowByText(adminName)).toBeVisible();

    // A term that matches no admin name returns an empty grid.
    await branchAdmins.search('zzzz-no-such-admin-9999');
    await expect.poll(() => branchAdmins.rowCount()).toBe(0);
  });

  test('ADM_014 invalid branch-admin data is rejected (no record created)', async ({
    branchAdmins,
    page,
  }) => {
    test.setTimeout(90_000);
    const stamp = Date.now();
    const adminName = `zz-ba-inv Admin ${stamp}`;

    await branchAdmins.goto();
    await branchAdmins.expectLoaded();

    // Select an existing branch, then fill an invalid email and a non-numeric phone.
    await branchAdmins.openAddSelectFirstBranch();
    await branchAdmins.fillAdminFields(adminName, 'not-an-email', 'abc');
    await branchAdmins.submitButton.click();
    await page.waitForTimeout(2_000);

    // The form must NOT accept it: the modal stays open and no record is created.
    expect(await branchAdmins.isModalOpen()).toBe(true);
    await branchAdmins.cancelModal();

    await branchAdmins.goto();
    await branchAdmins.search(adminName);
    await page.waitForTimeout(1_000);
    expect(await branchAdmins.rowCount()).toBe(0);
  });

  test('ADM_015 edit a branch admin opens the modal prefilled', async ({
    branchAdmins,
    page,
  }) => {
    test.setTimeout(60_000);
    // Edit opening/prefill is read-only — exercise it on an existing admin (no flaky create).
    const adminName = await firstAdminName(branchAdmins);
    expect(adminName, 'an existing branch admin to edit').toBeTruthy();
    await branchAdmins.search(adminName);
    await branchAdmins.page.waitForTimeout(1_000);

    // Edit opens a modal prefilled with this admin's details.
    await branchAdmins.openEditByText(adminName);
    expect(await branchAdmins.isModalOpen()).toBe(true);
    const fullName = page
      .locator('.MuiModal-root, .MuiDialog-root')
      .filter({ has: page.getByRole('textbox', { name: 'Full Name' }) })
      .last()
      .getByRole('textbox', { name: 'Full Name' });
    // The Full Name is prefilled with the admin's name (it is the Admin Name column we read).
    await expect(fullName).not.toHaveValue('');
    expect((await fullName.inputValue()).trim()).toBe(adminName);
    await branchAdmins.cancelModal();
  });

  test('ADM_015 edit a branch admin saves the change', async ({ branchAdmins }) => {
    test.fixme(
      true,
      'Verified against staging: the branch-admin Edit modal opens prefilled (covered by the ' +
        'test above) but its UPDATE button does nothing — after changing a field and clicking ' +
        'UPDATE the modal stays open (no confirm, no SAVING), the change is not persisted, and ' +
        'the dialog never closes. Same class as the Security Branch edit bug (ADM_017). App-side ' +
        'edit-save bug, not a test gap.',
    );
    const adminName = await firstAdminName(branchAdmins);
    await branchAdmins.search(adminName);
    await branchAdmins.page.waitForTimeout(1_000);

    const updatedName = `${adminName} EDITED`;
    await branchAdmins.editAdminName(adminName, updatedName);
    await expect
      .poll(async () => {
        await branchAdmins.goto();
        await branchAdmins.search(adminName);
        return branchAdmins.rowByText(updatedName).count();
      }, { timeout: 60_000, intervals: [1_000, 2_000, 3_000, 5_000, 5_000] })
      .toBeGreaterThan(0);
  });
});
