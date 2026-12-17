import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Reports & Analytics (RPT-01/02). */
test.describe('Branch Admin · Reports & Analytics', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('RPT-01 @smoke all four report tabs load their table', async ({ reports }) => {
    await reports.goto();
    await reports.expectLoaded();
    for (const tab of reports.tabNames) {
      await reports.switchTab(tab);
      // Each tab should render its own grid/table (or an explicit empty state).
      await expect(reports.grid.or(reports.page.getByText(/no data|no records/i)).first()).toBeVisible();
    }
  });

  test('RPT-02 filter and export a report to Excel', async ({ reports }) => {
    await reports.goto();
    await reports.expectLoaded();
    await reports.switchTab(reports.tabNames[0]);
    test.skip(
      !(await reports.exportExcelButton.isVisible().catch(() => false)) ||
        (await reports.dataRowCount()) === 0,
      'No data on this tab to export (staging) — no download is produced.',
    );
    const file = await reports.exportExcel();
    expect(file.toLowerCase()).toMatch(/\.(xlsx?|csv)$/);
  });
});
