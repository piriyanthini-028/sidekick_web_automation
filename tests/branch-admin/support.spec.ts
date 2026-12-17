import { test, expect } from '../../fixtures/branch-admin';
import { hasBranchAdminCreds } from '../../auth/branch-admin-creds';

/**
 * Branch Admin · Support (SUP-01 Report an issue, SUP-02 Emergency Contacts).
 *
 * The Branch-Admin test sheet records BOTH as FAIL. These specs are written as real
 * regression guards (they assert the pages actually load) and are EXPECTED TO BE RED
 * until the app bug is fixed — deliberately NOT masked with test.skip/fixme, matching
 * the suite's policy of letting a failing test flag a genuine app defect.
 */
test.describe('Branch Admin · Support', () => {
  test.skip(!hasBranchAdminCreds(), 'Branch Admin credentials not configured.');

  test('SUP-01 Report an issue page loads (known app defect — expected red)', async ({ support }) => {
    await support.gotoReportIssue();
    await support.expectReportIssueLoaded();
  });

  test('SUP-02 Emergency Contacts page loads (known app defect — expected red)', async ({ support }) => {
    await support.gotoEmergencyContacts();
    await support.expectEmergencyContactsLoaded();
  });
});
