import { type Page, type Locator, expect } from '@playwright/test';
import { BA_PATHS } from './paths';

/**
 * Branch Visits report (BVR-01/02).
 * Filters: report type, site, CSM, date range -> Generate Report. Results show the
 * visit records plus a compliance summary (Total / Compliant / Non-compliant /
 * Open / Closed). Exports to PDF and Excel.
 */
export class BranchVisitsPage {
  readonly page: Page;
  readonly path = BA_PATHS.branchVisits;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
  }

  get notFound(): Locator {
    return this.page.getByText(/Page Not Found/i);
  }

  get generateButton(): Locator {
    return this.page.getByRole('button', { name: /generate report/i });
  }

  get exportPdfButton(): Locator {
    return this.page.getByRole('button', { name: /export pdf|pdf/i }).first();
  }

  get exportExcelButton(): Locator {
    return this.page.getByRole('button', { name: /export excel|excel/i }).first();
  }

  get complianceSummary(): Locator {
    return this.page.getByText(/compliant|non-?compliant|total/i).first();
  }

  /** The "Total: N" figure in the compliance summary (0 when the report is empty). */
  async totalRecords(): Promise<number> {
    const text = await this.page
      .getByText(/Total:\s*\d+/i)
      .first()
      .innerText()
      .catch(() => 'Total: 0');
    const m = text.match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  get resultsGrid(): Locator {
    return this.page.getByRole('grid').or(this.page.getByRole('table')).first();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.generateButton).toBeVisible();
  }

  async generate(): Promise<void> {
    await this.generateButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(800);
  }

  /** Click an export button and capture the resulting download. */
  async export(which: 'pdf' | 'excel'): Promise<string> {
    const button = which === 'pdf' ? this.exportPdfButton : this.exportExcelButton;
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 15_000 }),
      button.click(),
    ]);
    return download.suggestedFilename();
  }
}
