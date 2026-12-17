import { type Page, type Locator, expect } from '@playwright/test';
import { BA_PATHS } from './paths';

/**
 * Reports & Analytics (RPT-01/02).
 * Four tabs — Appointments History, Vehicle Parking History, Incidents History,
 * Transfer History — each rendering its own table. Supports date/purpose/status
 * filtering and Export Excel.
 */
export class BaReportsPage {
  readonly page: Page;
  readonly path = BA_PATHS.reports;

  readonly tabNames: RegExp[] = [
    /appointments? history/i,
    /vehicle parking history/i,
    /incidents? history/i,
    /transfer history/i,
  ];

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
  }

  get notFound(): Locator {
    return this.page.getByText(/Page Not Found/i);
  }

  get grid(): Locator {
    return this.page.getByRole('grid').or(this.page.getByRole('table')).first();
  }

  tab(name: RegExp): Locator {
    return this.page.getByRole('tab', { name }).or(this.page.getByRole('link', { name })).first();
  }

  get exportExcelButton(): Locator {
    return this.page.getByRole('button', { name: /export excel|excel/i }).first();
  }

  /** Count of data rows in the active tab's grid (0 when the tab is empty). */
  async dataRowCount(): Promise<number> {
    await this.page.waitForLoadState('networkidle').catch(() => {});
    return this.grid
      .getByRole('row')
      .filter({ has: this.page.getByRole('cell') })
      .count()
      .catch(() => 0);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.tab(this.tabNames[0]).or(this.grid).first()).toBeVisible();
  }

  async switchTab(name: RegExp): Promise<void> {
    const t = this.tab(name);
    if (await t.isVisible().catch(() => false)) {
      await t.click();
      await this.page.waitForLoadState('networkidle').catch(() => {});
      await this.page.waitForTimeout(500);
    }
  }

  async exportExcel(): Promise<string> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 15_000 }),
      this.exportExcelButton.click(),
    ]);
    return download.suggestedFilename();
  }
}
