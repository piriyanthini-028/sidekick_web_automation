import { type Page, type Locator, expect } from '@playwright/test';
import { ListPage } from '../ListPage';

export type BaListConfig = {
  path: string;
  /** Plain-text page title / heading shown on the screen. */
  title: RegExp;
  /** Accessible name of the screen's primary "add/create" action, if any. */
  primaryAction?: RegExp;
};

/**
 * Configurable list page for the many Branch-Admin "a table loads here" screens.
 *
 * The existing suite uses one hand-written class per screen; the Branch-Admin area
 * has ~10 near-identical list screens, so this single configurable subclass of
 * ListPage covers them without duplicating boilerplate, while dedicated classes
 * (LocationTransfer, PhonePool, BranchVisits, Reports, Profile, Support) handle the
 * screens with distinctive flows.
 *
 * `expectLoaded` is deliberately tolerant: it asserts we are NOT on a 404 and that
 * the screen's grid OR its title OR its primary action is present — because these
 * routes are best-guesses and some screens render the title as plain text while
 * others (like the Sitrek SecurityBranchesPage) expose no title element at all.
 */
export class BaListPage extends ListPage {
  readonly path: string;
  readonly title: RegExp;
  readonly primaryActionName?: RegExp;

  constructor(page: Page, config: BaListConfig) {
    super(page);
    this.path = config.path;
    this.title = config.title;
    this.primaryActionName = config.primaryAction;
  }

  get primaryAction(): Locator {
    return this.page.getByRole('button', { name: this.primaryActionName ?? /add|create|new/i }).first();
  }

  override async expectLoaded(): Promise<void> {
    await expect(this.notFound).toHaveCount(0);
    const anchor = this.grid
      .or(this.pageTitle)
      .or(this.primaryAction);
    await expect(anchor.first()).toBeVisible();
  }

  /** The data row that contains `text`. */
  rowByText(text: string | RegExp): Locator {
    return this.rows.filter({ hasText: text }).first();
  }

  /** Column-header cells (used to assert a table exposes the expected columns). */
  get columnHeaders(): Locator {
    return this.grid.getByRole('columnheader');
  }

  async headerTexts(): Promise<string[]> {
    await this.grid.waitFor({ state: 'visible' }).catch(() => {});
    return (await this.columnHeaders.allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
  }

  /** Open the per-row 3-dot (⋮) actions menu for a row, revealing far-right actions first. */
  async openRowActions(text: string | RegExp): Promise<void> {
    await this.page.evaluate(() => {
      const el = document.querySelector('.MuiDataGrid-virtualScroller');
      if (el) (el as HTMLElement).scrollLeft = (el as HTMLElement).scrollWidth;
    });
    await this.page.waitForTimeout(200);
    await this.rowByText(text).getByRole('button').last().click();
  }
}
