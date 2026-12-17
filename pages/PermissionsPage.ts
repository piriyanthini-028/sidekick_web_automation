import { type Locator } from '@playwright/test';
import { ListPage } from './ListPage';

/**
 * Permissions list — nav "Roles & Permissions" > Permissions -> /apps/permissions/.
 * A read-only grid (NAME, CREATED DATE) of the 17 permission modules that back the
 * Add-Role permissions table. Paginated at 10 rows with a rows-per-page selector.
 */
export class PermissionsPage extends ListPage {
  readonly path = '/apps/permissions/';
  readonly title = /Permissions List/i;

  get nextPageButton(): Locator {
    return this.page.getByRole('button', { name: /go to next page/i });
  }

  get prevPageButton(): Locator {
    return this.page.getByRole('button', { name: /go to previous page/i });
  }

  /** The rows-per-page selector (MUI TablePagination combobox). */
  get rowsPerPage(): Locator {
    return this.page.getByRole('combobox').first();
  }

  /** The visible NAME (first-column) cell of each row on the current page.
   *  The grid hydrates asynchronously, so settle the network before reading. */
  async names(): Promise<string[]> {
    await this.grid.waitFor({ state: 'visible' }).catch(() => {});
    await this.page.waitForLoadState('networkidle').catch(() => {});
    const rows = await this.rows.all();
    const out: string[] = [];
    for (const r of rows) {
      out.push((await r.getByRole('cell').first().innerText()).trim());
    }
    return out.filter(Boolean);
  }

  async goToNextPage(): Promise<void> {
    await this.nextPageButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  async goToPrevPage(): Promise<void> {
    await this.prevPageButton.click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  /** Change the rows-per-page value (e.g. 25) via the MUI select. */
  async setRowsPerPage(value: number): Promise<void> {
    await this.rowsPerPage.click();
    await this.page.getByRole('option', { name: String(value), exact: true }).click();
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }
}
