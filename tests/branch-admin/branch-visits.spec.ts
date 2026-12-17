import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/** Branch Admin · Branch Visits report (BVR-01/02). */
test.describe('Branch Admin · Branch Visits', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('BVR-01 @smoke generate the Branch Visits report', async ({ branchVisits }) => {
    await branchVisits.goto();
    await branchVisits.expectLoaded();
    await branchVisits.generate();
    // Either matching records (grid) or the compliance summary should appear.
    await expect(branchVisits.resultsGrid.or(branchVisits.complianceSummary).first()).toBeVisible();
  });

  test('BVR-02 export the Branch Visits report (PDF then Excel)', async ({ branchVisits }) => {
    await branchVisits.goto();
    await branchVisits.expectLoaded();
    await branchVisits.generate();
    test.skip(
      (await branchVisits.totalRecords()) === 0,
      'Report has 0 records on staging — nothing to export (no download is produced).',
    );
    const pdf = await branchVisits.export('pdf');
    expect(pdf.toLowerCase()).toMatch(/\.pdf$/);
    const xlsx = await branchVisits.export('excel');
    expect(xlsx.toLowerCase()).toMatch(/\.(xlsx?|csv)$/);
  });
});
