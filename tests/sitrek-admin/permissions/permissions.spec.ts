import { test, expect } from '../../../fixtures/base';

/**
 * Roles & Permissions > Permissions  —  maps to ADM_055.
 * Read-only module list (17 permissions) that backs the Add-Role permissions table.
 */
test.describe('Permissions', () => {
  test('@smoke permissions list page loads', async ({ permissionsPage: permissions }) => {
    await permissions.goto();
    await permissions.expectLoaded();
  });

  test('ADM_055 list shows 17 permissions with Name and Created Date', async ({ permissionsPage: permissions }) => {
    await permissions.goto();
    await permissions.expectLoaded();
    // Columns.
    for (const col of ['NAME', 'CREATED DATE']) {
      await expect(permissions.grid.getByRole('columnheader', { name: col })).toBeVisible();
    }
    // Total server count.
    expect(await permissions.rowCount()).toBe(17);
  });

  test('ADM_055 permission names match the Add-Role modules', async ({ permissionsPage: permissions }) => {
    await permissions.goto();
    await permissions.expectLoaded();
    // These module names appear in the Add-Role permissions table; a representative set
    // must be present across the list (page 1 holds 10, page 2 the remaining 7).
    const expected = [
      'Dashboard',
      'Invoices',
      'Payments',
      'Customer Management',
      'User Management',
      'Roles Management',
      'Permission Management',
      'Change Password',
      'Report Issue',
      'Emergency Contacts',
    ];
    const page1 = await permissions.names();
    for (const name of expected) {
      expect(page1).toContain(name);
    }
  });

  test('ADM_055 paging forward and back works', async ({ permissionsPage: permissions }) => {
    await permissions.goto();
    await permissions.expectLoaded();
    await expect.poll(async () => (await permissions.names()).length).toBe(10); // 10 per page
    const firstPage = await permissions.names();

    await permissions.goToNextPage();
    await expect.poll(async () => (await permissions.names()).length).toBe(7); // 17 - 10
    const secondPage = await permissions.names();
    // Pages are distinct.
    expect(secondPage.some((n) => firstPage.includes(n))).toBe(false);

    await permissions.goToPrevPage();
    await expect.poll(async () => permissions.names()).toEqual(firstPage);
  });

  test('ADM_055 changing rows per page shows all permissions on one page', async ({
    permissionsPage: permissions,
  }) => {
    await permissions.goto();
    await permissions.expectLoaded();
    await permissions.setRowsPerPage(25);
    // The grid is virtualised (only on-screen rows are in the DOM), so assert the
    // pagination footer now puts all 17 on a single page rather than counting rows.
    await expect
      .poll(async () => (await permissions.paginationLabel.innerText()).replace(/\s/g, ''))
      .toMatch(/1[–-]17of17/);
  });

  test('ADM_055 search filters by name and clears back to full list', async ({ permissionsPage: permissions }) => {
    await permissions.goto();
    await permissions.expectLoaded();

    await permissions.search('Customer Management');
    await expect.poll(async () => {
      const r = await permissions.names();
      return r.length > 0 && r.every((n) => /customer management/i.test(n));
    }).toBe(true);

    await permissions.search('zzzz9999');
    await expect.poll(() => permissions.rowCount()).toBe(0);

    await permissions.search('');
    await expect.poll(() => permissions.rowCount()).toBe(17);
  });
});
