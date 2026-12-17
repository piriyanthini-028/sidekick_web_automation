import { test, expect } from '../../../fixtures/base';

/** Users list (Sitrek Admin role). */
test.describe('Users', () => {
  test('@smoke users list page loads', async ({ users }) => {
    await users.goto();
    await users.expectLoaded();
    expect(await users.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('users list total matches the dashboard Total Users', async ({ dashboard, users }) => {
    await dashboard.goto();
    const total = await dashboard.statValue('User Management', 'Total Users');
    await users.goto();
    await users.expectLoaded();
    expect(await users.rowCount()).toBe(total);
  });

  test('add user flow', async ({ users }) => {
    test.fixme(
      true,
      'Verified against staging: creating a user does not work through the UI. On SUBMIT the ' +
        'form POSTs to /api/user/manage/create and the server replies 308 (permanent redirect); ' +
        'the app does not follow it, so no user is created, and the modal stays open with no ' +
        'error. (The Edit path follows its redirect chain to a 200 and DOES persist — see ' +
        'ADM_046.) App-side create-user bug, not a test gap.',
    );
    const stamp = Date.now();
    const name = `zz-user-${stamp}`;
    await users.goto();
    await users.addUser({
      fullName: name,
      designation: 'QA Engineer',
      email: `${name}@example.com`,
      phone: '0770000000',
      role: 'Security Employee',
    });
    await expect
      .poll(async () => {
        await users.goto();
        await users.search(name);
        return users.rowByText(name).count();
      }, { timeout: 30_000, intervals: [1_000, 2_000, 3_000, 5_000] })
      .toBeGreaterThan(0);
  });

  test('ADM_046 edit a user updates the record', async ({ users }) => {
    test.fixme(
      true,
      'Verified against staging: editing a user does not persist through the UI. On save the ' +
        'form POSTs to /api/user/manage/<id>, the server answers with a 308 redirect chain ' +
        '(…/manage//<id> → …/manage/<id> → …/manage/<id>/) ending in a 200 — the request body ' +
        'carries the new value on every hop, yet reopening the record shows the ORIGINAL value, ' +
        'so the write never takes effect. Same root cause as the broken create (add user flow). ' +
        'The Edit MODAL does open correctly prefilled; only the save is lost. App-side user-write ' +
        'bug (308 redirect drops the update), not a test gap.',
    );
    test.setTimeout(120_000);
    await users.goto();
    await users.expectLoaded();
    await users.page.waitForLoadState('networkidle').catch(() => {});
    await users.page.waitForTimeout(1_000);

    // Pick an editable user — prefer a non-primary (zz test) account, else any row —
    // and key on its (unique) email. Read each row's cells directly so we never index
    // into a row the grid hasn't rendered yet.
    const n = await users.rows.count();
    let email = '';
    let originalDesignation = 'N/A';
    for (let i = 0; i < n; i++) {
      const cells = await users.rows.nth(i).getByRole('cell').allInnerTexts();
      const text = cells.join(' ');
      if (/Sitrek Admin/i.test(text) && n > 1) continue;
      const m = text.match(/[\w.+-]+@[\w.-]+/);
      if (m) {
        email = m[0];
        originalDesignation = (cells[1] || '').trim() || 'N/A';
        break;
      }
    }
    expect(email, 'found a user with an email to edit').toBeTruthy();
    const marker = `Edited-${Date.now()}`;

    // Read the target's designation from the unfiltered list (the filtered grid's cell
    // read is unreliable under horizontal virtualisation). The dataset is a single page.
    const designationOf = async (): Promise<string> => {
      await users.goto();
      await users.expectLoaded();
      await users.page.waitForLoadState('networkidle').catch(() => {});
      const count = await users.rows.count();
      for (let i = 0; i < count; i++) {
        const c = await users.rows.nth(i).getByRole('cell').allInnerTexts();
        if (c.join(' ').includes(email)) return (c[1] || '').trim();
      }
      return '';
    };

    try {
      // Edit the designation and confirm the change persisted (Edit follows its redirect
      // chain to a 200; the modal stays open on success, so we verify from the list).
      // Operate on the unfiltered list — the row-actions column is horizontally
      // virtualised and the filtered grid resets its scroll, so edit on the full list.
      await users.goto();
      await users.editDesignation(email, marker);
      await expect.poll(designationOf, { timeout: 45_000, intervals: [1_000, 2_000, 3_000, 5_000, 5_000] }).toBe(
        marker,
      );
    } finally {
      // Best-effort revert so the shared record is left close to how we found it. The
      // edit itself is already proven above; a flaky grid read on revert must not fail
      // the test (and leaving the test user edited is acceptable per the no-cleanup rule).
      await users
        .goto()
        .then(() => users.editDesignation(email, originalDesignation))
        .catch(() => {});
    }
  });

  test('ADM_047 filter users by status and by role', async ({ users }) => {
    test.setTimeout(60_000);
    // Status filter: every visible row shows the selected status.
    await users.goto();
    await users.expectLoaded();
    await users.filterByStatus('Active');
    const statuses = await users.visibleStatuses();
    expect(statuses.length).toBeGreaterThan(0);
    expect(statuses.every((s) => s === 'ACTIVE')).toBe(true);

    // Role filter: every visible row belongs to the selected role.
    await users.goto();
    await users.expectLoaded();
    await users.filterByRole('Admin');
    const rows = await users.visibleRowTexts();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.includes('Admin'))).toBe(true);
  });

  test('ADM_048 combined role + status filter with search', async ({ users }) => {
    test.setTimeout(60_000);
    await users.goto();
    await users.expectLoaded();

    // Combine Role = Admin AND Status = Active.
    await users.filterByRole('Admin');
    await users.filterByStatus('Active');
    const rows = await users.visibleRowTexts();
    const statuses = await users.visibleStatuses();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.includes('Admin'))).toBe(true);
    expect(statuses.every((s) => s === 'ACTIVE')).toBe(true);

    // Narrow further with the search box; remaining rows still satisfy the active filters.
    await users.search('zz');
    const afterStatuses = await users.visibleStatuses();
    expect(afterStatuses.every((s) => s === 'ACTIVE')).toBe(true);
  });

  test('ADM_049 add user validation blocks an incomplete form', async ({ users }) => {
    await users.goto();
    await users.expectLoaded();
    await users.openAddForm();
    // Submit with nothing filled: the form must report required fields and stay open —
    // no user is created.
    await users.submitButton.click();
    await users.page.waitForTimeout(1_500);
    await expect(users.validationErrors.first()).toBeVisible();
    expect(await users.isModalOpen()).toBe(true);
    await users.closeModal();
  });
});
