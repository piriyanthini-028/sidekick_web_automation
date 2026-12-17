import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Base class for the admin "list" pages (Clients, Branches, Invoices, Users).
 *
 * Verified against the live staging app: these screens render the data as an
 * ARIA grid (role="grid" with role="row"/role="cell"/role="columnheader"), NOT
 * an HTML <table>, and the page title is plain text (NOT a role="heading").
 * The data rows are grid rows that contain data cells, which excludes the
 * header row. Roles is a card layout, not a grid, so RolesPage overrides the
 * grid-based members below.
 */
export abstract class ListPage {
  readonly page: Page;
  abstract readonly path: string;
  /** Plain-text page title shown at the top of the content, e.g. "Users". */
  abstract readonly title: RegExp;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
  }

  // --- Locators (centralised) ---
  get pageTitle(): Locator {
    return this.page.getByText(this.title).first();
  }

  get notFound(): Locator {
    return this.page.getByText(/Page Not Found/i);
  }

  /** The data grid (MUI DataGrid renders role="grid", not an HTML table). */
  get grid(): Locator {
    return this.page.getByRole('grid').or(this.page.getByRole('table')).first();
  }

  /** Data rows only: grid rows that contain data cells (excludes the header row). */
  get rows(): Locator {
    return this.grid.getByRole('row').filter({ has: this.page.getByRole('cell') });
  }

  get searchBox(): Locator {
    return this.page.getByRole('searchbox').or(this.page.getByPlaceholder(/search/i)).first();
  }

  get addButton(): Locator {
    return this.page.getByRole('button', { name: /add|create|new/i }).first();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    await expect(this.grid).toBeVisible();
    await expect(this.pageTitle).toBeVisible();
  }

  /** The grid footer's pagination label, e.g. "1–1 of 1" (en-dash). */
  get paginationLabel(): Locator {
    return this.page.getByText(/\d+\s*[–-]\s*\d+\s+of\s+\d+/i).first();
  }

  /**
   * Total record count. Prefers the grid footer's server total ("x–y of N"),
   * which is authoritative and unaffected by page-size pagination. The grid
   * data loads asynchronously with no busy/loading flag — the footer briefly
   * reads "0–0 of 0" before the rows arrive — so we wait for the network to go
   * idle first to avoid reading a premature 0. Falls back to counting rendered
   * data rows if no footer is present.
   */
  async rowCount(): Promise<number> {
    await this.grid.waitFor({ state: 'visible' }).catch(() => {});
    await this.page.waitForLoadState('networkidle').catch(() => {});
    const label = await this.paginationLabel.innerText().catch(() => '');
    const match = label.match(/of\s+(\d+)/i);
    if (match) return parseInt(match[1], 10);
    return this.rows.count();
  }

  async search(term: string): Promise<void> {
    await this.searchBox.fill(term);
    // The filter fires a (debounced) request; wait for the grid to settle.
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }
}
