import { type Page, type Locator, expect } from '@playwright/test';
import { BA_PATHS } from './paths';

/**
 * Support (SUP-01 Report an issue, SUP-02 Emergency Contacts).
 *
 * NOTE: both scenarios are recorded as FAIL in the Branch-Admin test sheet, so these
 * specs act as regression guards — they assert the pages actually load. Keep them
 * RED until the app bug is fixed (mirrors the policy for the known A11Y failure:
 * a failing test here flags a real app defect and must not be masked).
 */
export class SupportPage {
  readonly page: Page;
  readonly reportPath = BA_PATHS.supportReport;
  readonly emergencyPath = BA_PATHS.supportEmergency;

  constructor(page: Page) {
    this.page = page;
  }

  get notFound(): Locator {
    return this.page.getByText(/Page Not Found|something went wrong|error/i);
  }

  // --- SUP-01: Report an issue ---
  async gotoReportIssue(): Promise<void> {
    await this.page.goto(this.reportPath, { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  get reportForm(): Locator {
    return this.page
      .locator('form')
      .or(this.page.getByRole('textbox').first())
      .or(this.page.getByRole('button', { name: /submit|send|report/i }));
  }

  async expectReportIssueLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.reportForm.first()).toBeVisible();
  }

  // --- SUP-02: Emergency Contacts ---
  async gotoEmergencyContacts(): Promise<void> {
    await this.page.goto(this.emergencyPath, { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  get emergencyContent(): Locator {
    return this.page
      .getByText(/emergency contacts?/i)
      .or(this.page.getByRole('grid'))
      .or(this.page.getByRole('table'));
  }

  async expectEmergencyContactsLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.emergencyContent.first()).toBeVisible();
  }
}
