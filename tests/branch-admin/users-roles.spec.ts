import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Users (USR-01/02) and Roles & Permissions (ROL-01/02). */
test.describe('Branch Admin · Users', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('USR-01 @smoke users list loads', async ({ users }) => {
    await users.goto();
    await users.expectLoaded();
    expect(await users.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('USR-02 add a system user', async ({ users }) => {
    test.setTimeout(120_000);
    const stamp = Date.now();
    const fullName = `zz-ba-user-${stamp}`;
    const email = `${fullName}@example.com`;

    await users.goto();
    await users.expectLoaded();

    // Pick a real role from the Add User dialog (first non-placeholder option), then add.
    const role = await firstRoleName(users);
    await users.addUser({
      fullName,
      designation: 'E2E Tester',
      email,
      phone: `07${String(stamp).slice(-8)}`,
      role,
    });

    // The modal does not auto-close on this app; confirm via the list instead.
    await users.goto();
    await users.expectLoaded();
    await users.search(fullName);
    await expect
      .poll(async () => {
        await users.goto();
        await users.expectLoaded();
        await users.search(fullName);
        return users.rowCount();
      }, { timeout: 60_000, intervals: [2_000, 3_000, 5_000, 5_000, 10_000] })
      .toBeGreaterThanOrEqual(1);
  });
});

/** Read the first real Role option from the Add User dialog, then close it. */
async function firstRoleName(users: import('../../pages/UsersPage').UsersPage): Promise<string> {
  await users.openAddForm();
  // Open the Role combobox and read the first non-placeholder option.
  await users.page.getByRole('combobox').first().click().catch(() => {});
  await users.page.waitForTimeout(300);
  const opts = users.page.getByRole('option');
  let role = 'Admin';
  const n = await opts.count();
  for (let i = 0; i < n; i++) {
    const label = (await opts.nth(i).innerText()).trim();
    if (label && !/^(none|select)/i.test(label)) { role = label; break; }
  }
  await users.page.keyboard.press('Escape').catch(() => {});
  await users.closeModal();
  return role;
}

test.describe('Branch Admin · Roles & Permissions', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('ROL-01 @smoke roles list loads', async ({ roles }) => {
    await roles.goto();
    await roles.expectLoaded();
    expect(await roles.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('ROL-02 permissions reference list loads', async ({ permissionsPage }) => {
    await permissionsPage.goto();
    await permissionsPage.expectLoaded();
    const names = await permissionsPage.names();
    expect(names.length).toBeGreaterThan(0);
  });

  test('ROL-01 add a role and assign permissions', async ({ roles }) => {
    test.setTimeout(120_000);
    const name = `zz-ba-role-${Date.now()}`;

    await roles.goto();
    await roles.expectLoaded();
    const before = await roles.rowCount();

    await roles.openAddForm();
    await roles.roleNameInput.fill(name);
    // Grant permissions in bulk via Select All, then submit.
    await roles.toggleSelectAll();
    expect(await roles.checkedCount()).toBeGreaterThanOrEqual(1);
    await roles.submitButton.click();
    await roles.page.waitForLoadState('networkidle').catch(() => {});
    await roles.page.waitForTimeout(1_500);

    await expect
      .poll(async () => {
        await roles.goto();
        await roles.expectLoaded();
        return roles.rowCount();
      }, { timeout: 60_000, intervals: [2_000, 3_000, 5_000, 5_000, 10_000] })
      .toBeGreaterThanOrEqual(before + 1);
  });
});
