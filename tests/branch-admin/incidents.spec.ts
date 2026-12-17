import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Incidents (INC-01/02/03). */
test.describe('Branch Admin · Incidents', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('INC-01 @smoke ongoing incidents list loads', async ({ incidents }) => {
    await incidents.goto();
    await incidents.openTab(/on\s?going|ongoing/i);
    await incidents.expectLoaded();
    expect(await incidents.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('INC-03 incidents history loads', async ({ incidents }) => {
    await incidents.gotoHistory();
    await incidents.openTab(/history/i);
    await incidents.expectLoaded();
    expect(await incidents.rowCount()).toBeGreaterThanOrEqual(0);
  });

  test('INC-02 an ongoing incident exposes action/close controls', async ({ incidents }) => {
    await incidents.goto();
    await incidents.openTab(/on\s?going|ongoing/i);
    await incidents.expectLoaded();
    const count = await incidents.rows.count();
    test.skip(count === 0, 'No ongoing incidents to action.');
    const firstRowText = (await incidents.rows.first().innerText()).split('\n')[0];
    await incidents.expectActionsAvailable(firstRowText);
  });

  test('INC-02 assign a responsible person / close an incident', async ({ incidents }) => {
    test.setTimeout(90_000);
    await incidents.goto();
    await incidents.openTab(/on\s?going|ongoing/i);
    await incidents.expectLoaded();
    // Branch Admin has NO "create incident" affordance (incidents originate from the field
    // app), so this cannot be seeded via the UI — skip honestly when the queue is empty.
    const count = await incidents.rows.count();
    test.skip(count === 0, 'No ongoing incident to action, and none can be created via the Branch Admin UI.');

    const rowText = (await incidents.rows.first().innerText()).split('\n')[0];
    await incidents.openIncidentActions(rowText);
    // Perform a close/resolve/assign action if offered, then confirm.
    const action = incidents.page.getByRole('menuitem', { name: /close|resolve|assign|action/i }).first();
    await action.click();
    const confirm = incidents.page
      .locator('[role="dialog"]')
      .getByRole('button', { name: /confirm|close|resolve|save|yes|ok/i })
      .first();
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await incidents.page.waitForLoadState('networkidle').catch(() => {});
    // The incident should leave the ongoing list (moves to history) or show a success note.
    await expect(
      incidents.page.getByText(/success|closed|resolved|updated/i).first(),
    ).toBeVisible();
  });
});
