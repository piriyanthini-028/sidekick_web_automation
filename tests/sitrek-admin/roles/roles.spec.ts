import { test, expect } from '../../../fixtures/base';

/** Roles & Permissions (Sitrek Admin role). */
test.describe('Roles & Permissions', () => {
  test('@smoke roles list page loads', async ({ roles }) => {
    await roles.goto();
    await roles.expectLoaded();
    expect(await roles.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('ADM_051 permission checkboxes: individual toggle and Select All', async ({ roles }) => {
    test.setTimeout(60_000);
    await roles.goto();
    await roles.expectLoaded();
    await roles.openAddForm();

    const total = await roles.checkboxCount();
    expect(total).toBeGreaterThan(1);
    // No permissions are granted by default.
    expect(await roles.checkedCount()).toBe(0);

    // Toggling a single permission checkbox grants it.
    await roles.toggleCheckbox(1);
    const afterOne = await roles.checkedCount();
    expect(afterOne).toBeGreaterThanOrEqual(1);

    // "Select All" grants permissions in bulk (far more than the single one).
    await roles.toggleSelectAll();
    const afterSelectAll = await roles.checkedCount();
    expect(afterSelectAll).toBeGreaterThanOrEqual(50);
    expect(afterSelectAll).toBeGreaterThan(afterOne);

    // Checkboxes still respond after a bulk select: toggling a (category) checkbox off
    // reduces the checked count.
    await roles.toggleCheckbox(1);
    expect(await roles.checkedCount()).toBeLessThan(afterSelectAll);

    await roles.cancelModal();
  });

  test('ADM_054 add role validation blocks an empty role name', async ({ roles }) => {
    await roles.goto();
    await roles.expectLoaded();
    await roles.openAddForm();
    // Submit without a role name: the form must report the error and stay open.
    await roles.submitButton.click();
    await roles.page.waitForTimeout(1_500);
    await expect(roles.validationErrors.first()).toBeVisible();
    expect(await roles.isModalOpen()).toBe(true);
    await roles.cancelModal();
  });

  test('ADM_053 an assigned role controls user access', async () => {
    test.fixme(
      true,
      'Out of scope for the admin UI: this asserts that a user assigned a limited-permission ' +
        'role is actually restricted in the app, which requires signing in AS that user in a ' +
        'separate authenticated session and exercising the restricted screens — the admin cannot ' +
        'observe another user’s effective access from this UI. It is also currently blocked ' +
        'upstream because creating/assigning a user does not persist (see Users ADM_046 / add ' +
        'user: /api/user/manage 308 redirect bug). Needs a dedicated per-role login fixture.',
    );
  });

  test('edit role permissions flow', async () => {
    test.fixme(true, 'Mutating: edit permissions + revert. Wire via API seeding.');
  });
});
